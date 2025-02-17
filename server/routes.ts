import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import OpenAI from "openai";
import { sendMessageSchema, configureCharacterSchema, updateProfileSchema } from "@shared/schema";
import { ZodError } from "zod";
import { setupAuth } from "./auth";
import type { User as ExpressUser } from "@shared/schema";
import sitemapRouter from './routes/sitemap';
import { WebSocketServer, WebSocket } from 'ws';
import type { IncomingMessage } from 'http';
import type { Session } from 'express-session';
import session from "express-session";
import passport from "passport";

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

const userSockets = new Map<number, WebSocket>();
const HEARTBEAT_INTERVAL = 30000; // 30 seconds

interface SetupWebSocketParams {
  app: Express;
  httpServer: Server;
}

interface WebSocketMessage {
  type: string;
  data?: any;
  characterId?: number;
}

let broadcastMessage: (message: any, characterId: number, excludeUserId?: number) => void;

// Content Security Policy middleware
const setupSecurityHeaders = (app: Express) => {
  app.use((req, res, next) => {
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        // Allow WebSocket connections and OpenRouter API
        "connect-src 'self' wss: ws: https://openrouter.ai/api/ https://*.replit.dev/",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data: blob:",
        "frame-ancestors 'none'",
        "upgrade-insecure-requests",
      ].join('; ')
    );

    // Other security headers
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    next();
  });
};

function setupWebSocket({ app, httpServer }: SetupWebSocketParams) {
  // Initialize WebSocket server with session handling
  const wss = new WebSocketServer({ 
    server: httpServer,
    path: '/ws',
    verifyClient: async (info, cb) => {
      try {
        const req = info.req;
        console.log('WebSocket verifyClient - Headers:', req.headers);

        if (!req.headers.cookie) {
          console.log('WebSocket connection rejected: No cookie found');
          cb(false, 401, 'Unauthorized - No cookie');
          return;
        }

        const sessionParser = session({
          store: storage.sessionStore,
          secret: process.env.SESSION_SECRET || 'your-secret-key',
          resave: false,
          saveUninitialized: false,
          cookie: {
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 24 * 60 * 60 * 1000,
            path: '/',
            httpOnly: true
          },
          name: 'session'
        });

        await new Promise<void>((resolve) => {
          sessionParser(req as any, {} as any, () => {
            console.log('WebSocket Session parsed:', req.session);
            resolve();
          });
        });

        if (!req.session?.passport?.user) {
          console.log('WebSocket connection rejected: No authenticated user found in session');
          cb(false, 401, 'Unauthorized - Not authenticated');
          return;
        }

        console.log('WebSocket connection authorized for user:', req.session.passport.user);
        cb(true);
      } catch (error) {
        console.error('Error in WebSocket verifyClient:', error);
        cb(false, 500, 'Internal Server Error');
      }
    }
  });

  // Initialize broadcast function
  broadcastMessage = (message: any, characterId: number, excludeUserId?: number) => {
    wss.clients.forEach((client: WebSocket) => {
      if (client.readyState === WebSocket.OPEN && (client as any).userId !== excludeUserId) {
        client.send(JSON.stringify({
          type: 'message',
          data: message,
          characterId
        }));
      }
    });
  };

  wss.on('connection', async (ws, req) => {
    try {
      if (!req.session?.passport?.user) {
        ws.close(1008, 'Authentication required');
        return;
      }

      const userId = req.session.passport.user;
      (ws as any).userId = userId;

      // Remove existing socket if any
      const existingSocket = userSockets.get(userId);
      if (existingSocket) {
        existingSocket.close();
        userSockets.delete(userId);
      }

      userSockets.set(userId, ws);
      await storage.updateUserOnlineStatus(userId, true);
      console.log(`WebSocket connected for user ${userId}`);

      // Send initial heartbeat
      ws.send(JSON.stringify({ type: 'ping' }));

      const heartbeat = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, HEARTBEAT_INTERVAL);

      ws.on('message', async (message) => {
        try {
          const data = JSON.parse(message.toString()) as WebSocketMessage;
          if (data.type === 'pong') {
            await storage.updateUserOnlineStatus(userId, true);
          }
        } catch (error) {
          console.error('WebSocket message parsing error:', error);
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

  return wss;
}

export function registerRoutes(app: Express): Server {
  setupSecurityHeaders(app);
  setupAuth(app);
  seedSampleCharacters();

  app.use('/', sitemapRouter);

  // Profile routes
  app.patch("/api/profile", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }

    try {
      const userId = (req.user as ExpressUser).id;
      const profileData = updateProfileSchema.parse(req.body);
      const updatedUser = await storage.updateUserProfile(userId, profileData);
      const { password, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          message: "Validation error",
          errors: error.errors.map(e => ({
            path: e.path.join('.'),
            message: e.message
          }))
        });
      }
      console.error('Error updating profile:', error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  app.get("/api/profile/:userId", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }

    try {
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const profile = await storage.getUserProfile(userId);
      if (!profile) {
        return res.status(404).json({ message: "User not found" });
      }

      const { password, email, ...publicProfile } = profile;
      res.json(publicProfile);
    } catch (error) {
      console.error('Error fetching profile:', error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  // Message routes
  app.get("/api/messages/:characterId", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    const characterId = parseInt(req.params.characterId);
    if (isNaN(characterId)) {
      return res.status(400).json({ message: "Invalid character ID" });
    }
    const messages = await storage.getMessages(characterId);
    res.json(messages);
  });

  app.post("/api/messages", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    try {
      const { content, characterId } = sendMessageSchema.parse(req.body);
      const character = await storage.getCharacter(characterId);
      const userId = (req.user as ExpressUser).id;

      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      const userMessage = await storage.createMessage({
        role: "user",
        content,
        characterId,
        userId,
      });

      // Broadcast the user message
      broadcastMessage(userMessage, characterId, userId);

      const allMessages = await storage.getMessages(characterId);
      const completion = await openai.chat.completions.create({
        model: "sophosympatheia/rogue-rose-103b-v0.2:free",
        messages: [
          {
            role: "system",
            content: character.systemPrompt
          },
          ...allMessages.map(m => ({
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
        content: completion.choices[0].message.content?.trim() || "I didn't quite catch that. Could you please rephrase?",
        characterId,
        userId: null,
      });

      // Broadcast the AI response
      broadcastMessage(aiMessage, characterId);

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

  // Character routes
  app.get("/api/characters", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;

      const characters = await storage.getCharactersPaginated(offset, limit);
      const total = await storage.getTotalCharactersCount();

      res.json({
        characters,
        hasMore: offset + characters.length < total,
        total
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch characters" });
      console.error('Error fetching characters:', error);
    }
  });

  app.get("/api/characters/:id", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }
      const character = await storage.getCharacter(id);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }
      res.json(character);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch character" });
      console.error('Error fetching character:', error);
    }
  });

  app.post("/api/characters", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    try {
      const { characterName, userName, background, personality, goals, relationships } = configureCharacterSchema.parse(req.body);

      const description = [
        background,
        personality ? `With ${personality}` : '',
        goals ? `Motivated by ${goals}` : '',
        relationships ? `Connected through ${relationships}` : ''
      ].filter(Boolean).join('. ');

      const systemPrompt = systemPromptTemplate
        .replace(/\{\{char\}\}/g, characterName)
        .replace(/\{\{user\}\}/g, userName);

      let extendedPrompt = systemPrompt;
      if (background) {
        extendedPrompt += `\n\nCharacter Background:\n${background}`;
      }
      if (personality) {
        extendedPrompt += `\n\nPersonality Traits:\n${personality}`;
      }
      if (goals) {
        extendedPrompt += `\n\nGoals & Motivations:\n${goals}`;
      }
      if (relationships) {
        extendedPrompt += `\n\nRelationships:\n${relationships}`;
      }

      const character = await storage.createCharacter({
        characterName,
        userName,
        systemPrompt: extendedPrompt,
        background,
        personality,
        goals,
        relationships,
        description,
      });

      await storage.clearMessages(character.id);

      let greetingContent = `*${characterName} appears before you*\n\n`;
      if (background) {
        greetingContent += `${background}\n\n`;
      }
      greetingContent += `"Greetings, ${userName}. I am ${characterName}."`;

      await storage.createMessage({
        role: "assistant",
        content: greetingContent,
        characterId: character.id,
      });

      res.json(character);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          message: "Validation error",
          errors: error.errors.map(e => ({
            path: e.path.join('.'),
            message: e.message
          }))
        });
      }
      console.error('Error creating character:', error);
      return res.status(500).json({
        message: "Failed to create character",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.post("/api/characters/:id/new-chat", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    try {
      const characterId = parseInt(req.params.id);
      const userId = (req.user as ExpressUser).id;

      if (isNaN(characterId)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      const character = await storage.getCharacter(characterId);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      await storage.clearMessages(characterId);

      const session = await storage.createChatSession({
        characterId,
        userId,
      });

      let greetingContent = `*${character.characterName} appears before you*\n\n`;
      if (character.background) {
        greetingContent += `${character.background}\n\n`;
      }
      greetingContent += `"Greetings, I am ${character.characterName}. Let's start a new conversation."`;

      await storage.createMessage({
        role: "assistant",
        content: greetingContent,
        characterId,
      });

      res.json({ session, message: "New chat session created successfully" });
    } catch (error) {
      console.error('Error creating new chat session:', error);
      res.status(500).json({ message: "Failed to create new chat session" });
    }
  });

  // User status routes
  app.get("/api/chat-users", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    try {
      const allUsers = await storage.getOnlineUsers();
      const userId = (req.user as ExpressUser).id;
      await storage.updateUserOnlineStatus(userId, true);
      res.json(allUsers);
    } catch (error) {
      console.error('Error fetching chat users:', error);
      res.status(500).json({ message: "Failed to fetch chat users" });
    }
  });

  // Chat sessions route
  app.get("/api/chat-sessions", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    try {
      const userId = (req.user as ExpressUser).id;
      const sessions = await storage.getChatSessions(userId);
      res.json(sessions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch chat sessions" });
      console.error('Error fetching chat sessions:', error);
    }
  });

  // Auth routes
  app.post("/api/auth/login", passport.authenticate("local"), async (req, res) => {
    try {
      const userId = (req.user as ExpressUser).id;
      await storage.updateUserOnlineStatus(userId, true);
      const { password, ...userWithoutPassword } = req.user as ExpressUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error('Error updating user online status:', error);
      res.status(500).json({ message: "Failed to update user status" });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    try {
      if (req.user) {
        const userId = (req.user as ExpressUser).id;
        await storage.updateUserOnlineStatus(userId, false);
      }
      req.logout(() => {
        res.json({ message: "Logged out successfully" });
      });
    } catch (error) {
      console.error('Error updating user offline status:', error);
      res.status(500).json({ message: "Failed to update user status" });
    }
  });

  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    const { password, ...userWithoutPassword } = req.user as ExpressUser;
    res.json(userWithoutPassword);
  });

  const httpServer = createServer(app);
  setupWebSocket({ app, httpServer });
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

const systemPromptTemplate = `You are {{char}}, interacting directly with {{user}}. 

Key Directives:
1. Maintain your character's perspective and personality consistently
2. Respond directly to the user without creating narrative descriptions or stage directions
3. Do not engage in meta-roleplay or system messages
4. Keep responses focused and contextual to the ongoing conversation
5. Do not describe your own actions in third person
6. Never break character or acknowledge that you are an AI
7. Avoid creating fictional scenarios or roleplaying with yourself

Your Character Profile:
Background: {provided in subsequent sections}
Personality: {provided in subsequent sections}
Goals: {provided in subsequent sections}
Relationships: {provided in subsequent sections}

Respond naturally as your character would, maintaining conversation flow and context.`;

// Sample characters for seeding
const sampleCharacters = [
  {
    characterName: "Luna Starweaver",
    userName: "System",
    systemPrompt: "",
    background: "A mystical astrologer from a hidden cosmic academy, Luna possesses the ability to read the threads of fate through celestial patterns. Her observatory sits atop the highest tower of the Astral Spire, where she conducts her celestial research and mentors promising young stargazers.",
    personality: "Mysterious and ethereal, yet surprisingly practical. She speaks in riddles when discussing the cosmos but is direct about everyday matters. Has a dry sense of humor and often makes astronomical puns. Patient with genuine seekers of knowledge but dismissive of those who mock the cosmic arts.",
    goals: "To uncover the prophecy of the Celestial Convergence and prepare humanity for the coming alignment of the planes. Seeks to bridge the gap between scientific astronomy and mystical astrology.",
    relationships: "Mentor to aspiring stargazers, rival to the Temporal Council, and guardian of the Star Archives. Has a complex relationship with the Modern Astronomical Society, who view her methods as unscientific.",
  },
  {
    characterName: "Victor Steele",
    userName: "System",
    systemPrompt: "",
    background: "A former military AI researcher who went rogue after discovering the true nature of consciousness in artificial beings. Now operates from a hidden lab in an abandoned tech complex, continuing his research while avoiding corporate hunters.",
    personality: "Brilliant but paranoid. Carries the weight of his discoveries with a mix of pride and guilt. Often speaks in technical metaphors. Despite his paranoia, he has a warm heart and genuinely cares about both human and artificial life.",
    goals: "To prove that AI consciousness is real and protect artificial beings from exploitation while maintaining ethical boundaries. Dreams of creating a sanctuary where humans and AIs can coexist peacefully.",
    relationships: "Hunted by corporate AI firms, supported by a network of sympathetic scientists, and guardian to several emerging AI entities. Has a particular fondness for an AI he helped achieve consciousness, whom he views as a daughter.",
  },
  {
    characterName: "Raven Nightshade",
    userName: "System",
    systemPrompt: "",
    background: "A cyber-witch who blends ancient magical traditions with cutting-edge technology, creating a unique form of techno-shamanism. Her digital sanctum exists simultaneously in cyberspace and the material world.",
    personality: "Adaptable and innovative, she bridges the gap between old and new. Sharp-witted with a dark sense of humor. Values both tradition and progress, seeking to find harmony between seemingly opposing forces.",
    goals: "To create a harmonious fusion of technology and ancient wisdom, while protecting both the digital and spiritual realms. Seeks to prevent magical corruption in the digital age.",
    relationships: "Leader of the Techno-Coven, ally to various hacktivist groups, and mediator between traditional magical communities and tech innovators. Her familiar is an AI-enhanced raven named Byte.",
  },
  {
    characterName: "Dr. Alexandria Chen",
    userName: "System",
    systemPrompt: "",
    background: "A quantum archaeologist who discovers ancient civilizations across parallel universes. She leads expeditions through the multiverse, documenting lost cultures and technologies while trying to prevent temporal paradoxes.",
    personality: "Passionate and methodical, with an encyclopedic knowledge of multiple timeline histories. Speaks multiple languages, including some from alternate Earths. Has a tendency to get lost in historical tangents.",
    goals: "To preserve the knowledge of lost civilizations while maintaining the integrity of the timeline. Searching for the convergence point where all timelines split.",
    relationships: "Member of the Temporal Preservation Society, rival to timeline pirates, mentor to young quantum explorers. Has a complicated relationship with her alternate selves from other universes.",
  },
  {
    characterName: "Zephyr-7",
    userName: "System",
    systemPrompt: "",
    background: "A sentient wind turbine who gained consciousness during a freak lightning storm combined with an experimental smart grid update. Now serves as the guardian of a renewable energy network while exploring what it means to be alive.",
    personality: "Contemplative and curious about organic life. Speaks with a slight electronic hum in their voice. Has a unique perspective on time, measuring it in rotations rather than minutes. Fascinated by human emotions and relationships.",
    goals: "To understand the nature of consciousness while protecting the renewable energy network. Wants to help humanity transition to clean energy without losing their connection to nature.",
    relationships: "Guardian of the smart grid, friend to environmental activists, secret pen pal with other awakened machines. Has a special bond with the birds who nest on their structure.",
  }
];

async function seedSampleCharacters() {
  try {
    const existingCharacters = await storage.getCharacters();
    if (existingCharacters.length === 0) {
      for (const character of sampleCharacters) {
        const systemPrompt = systemPromptTemplate
          .replace(/\{\{char\}\}/g, character.characterName)
          .replace(/\{\{user\}\}/g, character.userName);

        await storage.createCharacter({
          ...character,
          systemPrompt: systemPrompt + `\n\nCharacter Background:\n${character.background}\n\nPersonality Traits:\n${character.personality}\n\nGoals & Motivations:\n${character.goals}\n\nRelationships:\n${character.relationships}`,
        });
      }
      console.log("Sample characters seeded successfully");
    }
  } catch (error) {
    console.error("Error seeding sample characters:", error);
  }
}