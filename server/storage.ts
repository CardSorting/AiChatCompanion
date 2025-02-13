import { messages, characters, users, type Message, type InsertMessage, type Character, type InsertCharacter, type User, type InsertUser } from "@shared/schema";
import { db, pool } from "./db";
import { asc, eq, sql } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  getMessages(characterId: number): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  clearMessages(characterId: number): Promise<void>;
  getCharacter(id: number): Promise<Character | undefined>;
  getCharacters(): Promise<Character[]>;
  getCharactersPaginated(offset: number, limit: number): Promise<Character[]>;
  getTotalCharactersCount(): Promise<number>;
  createCharacter(character: InsertCharacter): Promise<Character>;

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

  async getMessages(characterId: number): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(eq(messages.characterId, characterId))
      .orderBy(asc(messages.timestamp));
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db
      .insert(messages)
      .values(insertMessage)
      .returning();
    return message;
  }

  async clearMessages(characterId: number): Promise<void> {
    await db
      .delete(messages)
      .where(eq(messages.characterId, characterId));
  }

  async getCharacter(id: number): Promise<Character | undefined> {
    const [character] = await db
      .select()
      .from(characters)
      .where(eq(characters.id, id));
    return character;
  }

  async getCharacters(): Promise<Character[]> {
    return await db.select().from(characters);
  }

  async getCharactersPaginated(offset: number, limit: number): Promise<Character[]> {
    return await db
      .select()
      .from(characters)
      .limit(limit)
      .offset(offset)
      .orderBy(asc(characters.id));
  }

  async getTotalCharactersCount(): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(characters);
    return result[0].count;
  }

  async createCharacter(insertCharacter: InsertCharacter): Promise<Character> {
    const [character] = await db
      .insert(characters)
      .values(insertCharacter)
      .returning();
    return character;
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