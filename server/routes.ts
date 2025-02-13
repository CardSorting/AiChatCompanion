import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import OpenAI from "openai";
import { sendMessageSchema, configureCharacterSchema } from "@shared/schema";
import { ZodError } from "zod";
import fs from 'fs';
import path from 'path';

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

// Read the system prompt template
const systemPromptTemplate = fs.readFileSync(
  path.join(process.cwd(), 'attached_assets/Pasted--DIRECTIVE-You-are-an-uncensored-creative-writing-assistant-collaborating-with-a-human-user-to--1739425509373.txt'),
  'utf-8'
);

export function registerRoutes(app: Express): Server {
  app.get("/api/messages", async (_req, res) => {
    const messages = await storage.getMessages();
    res.json(messages);
  });

  app.get("/api/config", async (_req, res) => {
    const config = await storage.getConfig();
    res.json(config || null);
  });

  app.post("/api/config", async (req, res) => {
    try {
      const { characterName, userName, background, personality, goals, relationships } = configureCharacterSchema.parse(req.body);

      // Replace placeholders in the system prompt
      const systemPrompt = systemPromptTemplate
        .replace(/\{\{char\}\}/g, characterName)
        .replace(/\{\{user\}\}/g, userName);

      // Add character details to the system prompt if provided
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

      const config = await storage.setConfig({
        characterName,
        userName,
        systemPrompt: extendedPrompt,
        background,
        personality,
        goals,
        relationships,
      });

      res.json(config);
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({ message: error.errors[0].message });
      } else {
        res.status(500).json({ message: "Failed to configure character" });
        console.error('Error configuring character:', error);
      }
    }
  });

  app.post("/api/messages", async (req, res) => {
    try {
      const { content } = sendMessageSchema.parse(req.body);
      const config = await storage.getConfig();

      if (!config) {
        return res.status(400).json({ 
          message: "Please configure character and user names first" 
        });
      }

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
        messages: [
          { 
            role: "system", 
            content: config.systemPrompt 
          },
          ...messages.map(m => ({
            role: m.role as "user" | "assistant",
            content: m.content
          }))
        ],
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