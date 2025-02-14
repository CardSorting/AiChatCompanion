import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  role: text("role").notNull(),
  content: text("content").notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  characterId: integer("character_id").notNull(),
  userId: integer("user_id"), 
});

export const characters = pgTable("characters", {
  id: serial("id").primaryKey(),
  characterName: text("character_name").notNull(),
  userName: text("user_name").notNull(),
  systemPrompt: text("system_prompt").notNull(),
  background: text("background"),
  personality: text("personality"),
  goals: text("goals"),
  relationships: text("relationships"),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  displayName: text("display_name"),
  avatarColor: text("avatar_color").default('#6366f1'),
  bio: text("bio"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  isOnline: boolean("is_online").default(false).notNull(),
  lastSeen: timestamp("last_seen").defaultNow().notNull(),
});

export const chatSessions = pgTable("chat_sessions", {
  id: serial("id").primaryKey(),
  characterId: integer("character_id").notNull(),
  userId: integer("user_id").notNull(),
  lastMessageTimestamp: timestamp("last_message_timestamp").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMessageSchema = createInsertSchema(messages).pick({
  role: true,
  content: true,
  characterId: true,
  userId: true,
});

export const insertCharacterSchema = createInsertSchema(characters).pick({
  characterName: true,
  userName: true,
  systemPrompt: true,
  background: true,
  personality: true,
  goals: true,
  relationships: true,
  description: true,
});

export const insertUserSchema = createInsertSchema(users)
  .pick({
    username: true,
    email: true,
    password: true,
    displayName: true,
    avatarColor: true,
    bio: true,
    isOnline: true,
    lastSeen: true,
  })
  .extend({
    password: z.string().min(6, "Password must be at least 6 characters"),
    email: z.string().email("Invalid email address"),
    displayName: z.string().optional(),
    avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid color format").optional(),
    bio: z.string().max(160, "Bio must be 160 characters or less").optional(),
    isOnline: z.boolean().optional(),
    lastSeen: z.date().optional(),
  });

export const updateProfileSchema = insertUserSchema
  .omit({ username: true, email: true, password: true })
  .extend({
    displayName: z.string().max(50, "Display name must be 50 characters or less").optional(),
    avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid color format").optional(),
    bio: z.string().max(160, "Bio must be 160 characters or less").optional(),
  });

export const insertChatSessionSchema = createInsertSchema(chatSessions).pick({
  characterId: true,
  userId: true,
});

export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export const sendMessageSchema = z.object({
  content: z.string().min(1, "Message cannot be empty"),
  characterId: z.number(),
});

export const configureCharacterSchema = z.object({
  characterName: z.string().min(1, "Character name is required"),
  userName: z.string().min(1, "User name is required"),
  background: z.string().optional(),
  personality: z.string().optional(),
  goals: z.string().optional(),
  relationships: z.string().optional(),
  description: z.string().optional(),
});

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type SendMessageRequest = z.infer<typeof sendMessageSchema>;
export type Character = typeof characters.$inferSelect;
export type InsertCharacter = z.infer<typeof insertCharacterSchema>;
export type ConfigureCharacterRequest = z.infer<typeof configureCharacterSchema>;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginRequest = z.infer<typeof loginSchema>;
export type ChatSession = typeof chatSessions.$inferSelect;
export type InsertChatSession = z.infer<typeof insertChatSessionSchema>;
export type UpdateProfile = z.infer<typeof updateProfileSchema>;