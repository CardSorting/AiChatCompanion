import { messages, config, type Message, type InsertMessage, type Config, type InsertConfig } from "@shared/schema";
import { db } from "./db";
import { asc } from "drizzle-orm";

export interface IStorage {
  getMessages(): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  clearMessages(): Promise<void>;
  getConfig(): Promise<Config | undefined>;
  setConfig(config: InsertConfig): Promise<Config>;
  getCharacters(): Promise<Config[]>;
}

export class DatabaseStorage implements IStorage {
  async getMessages(): Promise<Message[]> {
    return await db.select().from(messages).orderBy(asc(messages.timestamp));
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db
      .insert(messages)
      .values(insertMessage)
      .returning();
    return message;
  }

  async clearMessages(): Promise<void> {
    await db.delete(messages);
  }

  async getConfig(): Promise<Config | undefined> {
    const [currentConfig] = await db.select().from(config);
    return currentConfig;
  }

  async setConfig(insertConfig: InsertConfig): Promise<Config> {
    // Delete existing config first
    await db.delete(config);

    // Then insert new config
    const [newConfig] = await db
      .insert(config)
      .values(insertConfig)
      .returning();
    return newConfig;
  }

  async getCharacters(): Promise<Config[]> {
    return await db.select().from(config);
  }
}

export const storage = new DatabaseStorage();