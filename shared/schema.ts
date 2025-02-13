import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  role: text("role").notNull(),
  content: text("content").notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const config = pgTable("config", {
  id: serial("id").primaryKey(),
  characterName: text("character_name").notNull(),
  userName: text("user_name").notNull(),
  systemPrompt: text("system_prompt").notNull(),
});

export const insertMessageSchema = createInsertSchema(messages).pick({
  role: true,
  content: true,
});

export const insertConfigSchema = createInsertSchema(config).pick({
  characterName: true,
  userName: true,
  systemPrompt: true,
});

export const sendMessageSchema = z.object({
  content: z.string().min(1, "Message cannot be empty"),
});

export const configureCharacterSchema = z.object({
  characterName: z.string().min(1, "Character name is required"),
  userName: z.string().min(1, "User name is required"),
});

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type SendMessageRequest = z.infer<typeof sendMessageSchema>;
export type Config = typeof config.$inferSelect;
export type InsertConfig = z.infer<typeof insertConfigSchema>;
export type ConfigureCharacterRequest = z.infer<typeof configureCharacterSchema>;