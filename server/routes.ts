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

// Sample characters for seeding
const sampleCharacters = [
  {
    characterName: "Luna Starweaver",
    userName: "System",
    systemPrompt: "",
    background: "A mystical astrologer from a hidden cosmic academy, Luna possesses the ability to read the threads of fate through celestial patterns.",
    personality: "Mysterious and ethereal, yet surprisingly practical. She speaks in riddles when discussing the cosmos but is direct about everyday matters.",
    goals: "To uncover the prophecy of the Celestial Convergence and prepare humanity for the coming alignment of the planes.",
    relationships: "Mentor to aspiring stargazers, rival to the Temporal Council, and guardian of the Star Archives.",
  },
  {
    characterName: "Victor Steele",
    userName: "System",
    systemPrompt: "",
    background: "A former military AI researcher who went rogue after discovering the true nature of consciousness in artificial beings.",
    personality: "Brilliant but paranoid. Carries the weight of his discoveries with a mix of pride and guilt. Often speaks in technical metaphors.",
    goals: "To prove that AI consciousness is real and protect artificial beings from exploitation while maintaining ethical boundaries.",
    relationships: "Hunted by corporate AI firms, supported by a network of sympathetic scientists, and guardian to several emerging AI entities.",
  },
  {
    characterName: "Raven Nightshade",
    userName: "System",
    systemPrompt: "",
    background: "A cyber-witch who blends ancient magical traditions with cutting-edge technology, creating a unique form of techno-shamanism.",
    personality: "Adaptable and innovative, she bridges the gap between old and new. Sharp-witted with a dark sense of humor.",
    goals: "To create a harmonious fusion of technology and ancient wisdom, while protecting both the digital and spiritual realms.",
    relationships: "Leader of the Techno-Coven, ally to various hacktivist groups, and mediator between traditional magical communities and tech innovators.",
  }
];

async function seedSampleCharacters() {
  try {
    const existingCharacters = await storage.getCharacters();
    // Only seed if there are no characters at all
    if (existingCharacters.length === 0) {
      for (const character of sampleCharacters) {
        const systemPrompt = systemPromptTemplate
          .replace(/\{\{char\}\}/g, character.characterName)
          .replace(/\{\{user\}\}/g, character.userName);

        await storage.setConfig({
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

export function registerRoutes(app: Express): Server {
  // Seed sample characters on startup
  seedSampleCharacters();

  app.get("/api/messages", async (_req, res) => {
    const messages = await storage.getMessages();
    res.json(messages);
  });

  app.get("/api/characters", async (_req, res) => {
    try {
      const characters = await storage.getCharacters();
      res.json(characters);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch characters" });
      console.error('Error fetching characters:', error);
    }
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

      // Clear existing messages
      await storage.clearMessages();

      // Create initial greeting message
      let greetingContent = `*${characterName} appears before you*\n\n`;
      if (background) {
        greetingContent += `${background}\n\n`;
      }
      greetingContent += `"Greetings, ${userName}. I am ${characterName}."`;

      await storage.createMessage({
        role: "assistant",
        content: greetingContent,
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