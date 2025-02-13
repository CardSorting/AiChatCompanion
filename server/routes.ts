import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import OpenAI from "openai";
import { sendMessageSchema } from "@shared/schema";
import { ZodError } from "zod";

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

export function registerRoutes(app: Express): Server {
  app.get("/api/messages", async (_req, res) => {
    const messages = await storage.getMessages();
    res.json(messages);
  });

  app.post("/api/messages", async (req, res) => {
    try {
      const { content } = sendMessageSchema.parse(req.body);

      // Store user message
      const userMessage = await storage.createMessage({
        role: "user",
        content,
      });

      // Get chat history
      const messages = await storage.getMessages();

      // Send to OpenRouter API
      const completion = await openai.chat.completions.create({
        model: "sophosympatheia/rogue-rose-103b-v0.2:free",
        messages: messages.map(m => ({
          role: m.role as "user" | "assistant",
          content: m.content
        })),
      });

      // Store AI response
      const aiMessage = await storage.createMessage({
        role: "assistant",
        content: completion.choices[0].message.content || "No response",
      });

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

  const httpServer = createServer(app);
  return httpServer;
}