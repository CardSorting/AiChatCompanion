import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import OpenAI from "openai";
import { sendMessageSchema, configureCharacterSchema, updateProfileSchema } from "@shared/schema";
import { ZodError } from "zod";
import fs from 'fs';
import path from 'path';
import { setupAuth } from "./auth";
import type { User as ExpressUser } from "@shared/schema";
import sitemapRouter from './routes/sitemap';
import { db } from './db';
import { eq, desc } from 'drizzle-orm';
import { users } from '@shared/schema';
import passport from "passport";
import { WebSocketServer, WebSocket } from 'ws';
import type { IncomingMessage } from 'http';
import type { Session } from 'express-session';
import session from "express-session";

// Extend IncomingMessage to include session
declare module 'http' {
  interface IncomingMessage {
    session?: Session & {
      passport?: {
        user?: number;
      };
    };
  }
}

interface Message {
  role: "user" | "assistant";
  content: string;
  characterId: number;
  userId?: number | null;
  id?: number;
  timestamp?: Date;
}

interface WebSocketMessage {
  type: 'ping' | 'pong' | 'new_message';
  message?: Message;
}

// Global WebSocket server instance
let wsServer: WebSocketServer | null = null;
const userSockets = new Map<number, WebSocket>();
const HEARTBEAT_INTERVAL = 30000; // 30 seconds

function getWebSocketServer(httpServer: Server): {
  wss: WebSocketServer,
  broadcastMessage: (message: Message) => void
} {
  if (wsServer) {
    return {
      wss: wsServer,
      broadcastMessage: (message: Message) => {
        const messageData: WebSocketMessage = {
          type: 'new_message',
          message: {
            role: message.role,
            content: message.content,
            characterId: message.characterId,
            userId: message.userId,
            id: message.id,
            timestamp: message.timestamp || new Date()
          },
        };

        wsServer?.clients.forEach((client) => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(messageData));
          }
        });
      }
    };
  }

  wsServer = new WebSocketServer({ 
    server: httpServer, 
    path: '/ws',
    verifyClient: async (info, cb) => {
      try {
        const req = info.req;
        if (!req.headers.cookie) {
          console.log('WebSocket connection rejected: No cookie');
          cb(false, 401, 'Unauthorized');
          return;
        }

        // Parse session from cookie
        const sessionParser = session({
          store: storage.sessionStore,
          secret: process.env.SESSION_SECRET || 'your-secret-key',
          resave: false,
          saveUninitialized: false,
          cookie: {
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 24 * 60 * 60 * 1000, // 24 hours
          }
        });

        // Promisify session parsing
        await new Promise((resolve) => {
          sessionParser(req as any, {} as any, () => {
            resolve(undefined);
          });
        });

        if (!req.session?.passport?.user) {
          console.log('WebSocket connection rejected: No authenticated user');
          cb(false, 401, 'Unauthorized');
          return;
        }

        cb(true);
      } catch (error) {
        console.error('Error in verifyClient:', error);
        cb(false, 500, 'Internal Server Error');
      }
    }
  });

  wsServer.on('connection', async (ws: WebSocket, req: IncomingMessage) => {
    try {
      if (!req.session?.passport?.user) {
        console.log('WebSocket connection rejected: No authenticated user');
        ws.close(1008, 'Authentication required');
        return;
      }

      const userId = req.session.passport.user;
      console.log(`WebSocket connected for user ${userId}`);

      // Clean up any existing socket for this user
      const existingSocket = userSockets.get(userId);
      if (existingSocket) {
        existingSocket.close();
        userSockets.delete(userId);
      }

      userSockets.set(userId, ws);
      await storage.updateUserOnlineStatus(userId, true);

      // Send initial heartbeat
      ws.send(JSON.stringify({ type: 'ping' }));

      // Set up heartbeat
      const heartbeat = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, HEARTBEAT_INTERVAL);

      ws.on('message', async (message: WebSocket.Data) => {
        try {
          const data = JSON.parse(message.toString()) as WebSocketMessage;
          if (data.type === 'pong') {
            await storage.updateUserOnlineStatus(userId, true);
          }
        } catch (error) {
          console.error('WebSocket message error:', error);
        }
      });

      ws.on('close', async () => {
        clearInterval(heartbeat);
        userSockets.delete(userId);
        await storage.updateUserOnlineStatus(userId, false);
        console.log(`WebSocket disconnected for user ${userId}`);
      });

      ws.on('error', async (error) => {
        console.error(`WebSocket error for user ${userId}:`, error);
        clearInterval(heartbeat);
        userSockets.delete(userId);
        await storage.updateUserOnlineStatus(userId, false);
      });
    } catch (error) {
      console.error('Error in WebSocket connection handler:', error);
      ws.close(1011, 'Internal server error');
    }
  });

  return {
    wss: wsServer,
    broadcastMessage: (message: Message) => {
      const messageData: WebSocketMessage = {
        type: 'new_message',
        message: {
          role: message.role,
          content: message.content,
          characterId: message.characterId,
          userId: message.userId,
          id: message.id,
          timestamp: message.timestamp || new Date()
        },
      };

      wsServer?.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify(messageData));
        }
      });
    }
  };
}

export function registerRoutes(app: Express): Server {
  setupAuth(app);
  seedSampleCharacters();
  app.use('/', sitemapRouter);

  // Register message routes
  app.post("/api/messages", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    try {
      const { content, characterId } = sendMessageSchema.parse(req.body);
      const character = await storage.getCharacter(characterId);
      const userId = (req.user as ExpressUser).id;

      if (!character) {
        return res.status(404).json({
          message: "Character not found"
        });
      }

      const sessions = await storage.getChatSessions(userId);
      const existingSession = sessions.find(s => s.characterId === characterId);

      if (!existingSession) {
        await storage.createChatSession({
          characterId,
          userId,
        });
      }

      const userMessage = await storage.createMessage({
        role: "user",
        content,
        characterId,
        userId,
      });

      const messages = await storage.getMessages(characterId);

      const completion = await openai.chat.completions.create({
        model: "sophosympatheia/rogue-rose-103b-v0.2:free",
        messages: [
          {
            role: "system",
            content: character.systemPrompt
          },
          ...messages.map(m => ({
            role: m.role as "user" | "assistant",
            content: m.content.replace(/\*.*?\*/g, '').trim()
          })).filter(m => m.content)
        ],
        temperature: 0.8,
        max_tokens: 500,
        frequency_penalty: 0.3,
        presence_penalty: 0.3,
      });

      const aiMessage = await storage.createMessage({
        role: "assistant",
        content: completion.choices[0].message.content?.replace(/\*.*?\*/g, '').trim() || "I didn't quite catch that. Could you please rephrase?",
        characterId,
        userId: null,
      });

      const { broadcastMessage } = getWebSocketServer(httpServer);
      broadcastMessage(userMessage);
      broadcastMessage(aiMessage);

      res.json({ userMessage, aiMessage });
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({ message: error.errors[0].message });
      } else {
        res.status(500).json({ message: "Failed to process message" });
        console.error('Error processing message:', error);
      }
    }
  });

  // Initialize HTTP server and WebSocket
  const httpServer = createServer(app);
  const { wss } = getWebSocketServer(httpServer);
  return httpServer;
}

if (!process.env.OPENROUTER_API_KEY) {
  throw new Error("OPENROUTER_API_KEY environment variable is required");
}

const openai = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
  defaultHeaders: {
    "HTTP-Referer": process.env.SITE_URL || "http://localhost:5000",
    "X-Title": "Chat App",
  },
});