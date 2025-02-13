import { messages, config, users, type Message, type InsertMessage, type Config, type InsertConfig, type User, type InsertUser } from "@shared/schema";
import { db, pool } from "./db";
import { asc, eq } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  getMessages(): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  clearMessages(): Promise<void>;
  getConfig(): Promise<Config | undefined>;
  setConfig(config: InsertConfig): Promise<Config>;
  getCharacters(): Promise<Config[]>;

  // User operations
  createUser(user: InsertUser): Promise<User>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUser(id: number): Promise<User | undefined>;

  // Session store
  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool: pool,
      createTableIfMissing: true,
    });
  }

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

  // User operations
  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db
      .insert(users)
      .values(user)
      .returning();
    return newUser;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email));
    return user;
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, id));
    return user;
  }
}

export const storage = new DatabaseStorage();