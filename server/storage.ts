import { messages, characters, users, chatSessions, type Message, type InsertMessage, type Character, type InsertCharacter, type User, type InsertUser, type ChatSession, type InsertChatSession } from "@shared/schema";
import { db, pool } from "./db";
import { asc, eq, sql, desc } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // Existing message operations
  getMessages(characterId: number): Promise<(Message & { sender?: User })[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  clearMessages(characterId: number): Promise<void>;

  // Existing character operations
  getCharacter(id: number): Promise<Character | undefined>;
  getCharacters(): Promise<Character[]>;
  getCharactersPaginated(offset: number, limit: number): Promise<Character[]>;
  getTotalCharactersCount(): Promise<number>;
  createCharacter(character: InsertCharacter): Promise<Character>;

  // Existing user operations
  createUser(user: InsertUser): Promise<User>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUser(id: number): Promise<User | undefined>;

  // New chat session operations
  createChatSession(session: InsertChatSession): Promise<ChatSession>;
  getChatSessions(userId: number): Promise<(ChatSession & { character: Character })[]>;
  updateSessionLastMessage(sessionId: number): Promise<void>;

  // New profile operations
  updateUserProfile(userId: number, profile: UpdateProfile): Promise<User>;
  getUserProfile(userId: number): Promise<User | undefined>;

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

  // Existing message methods
  async getMessages(characterId: number): Promise<(Message & { sender?: User })[]> {
    return await db
      .select({
        id: messages.id,
        role: messages.role,
        content: messages.content,
        timestamp: messages.timestamp,
        characterId: messages.characterId,
        userId: messages.userId,
        sender: users
      })
      .from(messages)
      .where(eq(messages.characterId, characterId))
      .leftJoin(users, eq(messages.userId, users.id))
      .orderBy(asc(messages.timestamp));
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db
      .insert(messages)
      .values(insertMessage)
      .returning();

    // Update last message timestamp for the session
    const [session] = await db
      .select()
      .from(chatSessions)
      .where(eq(chatSessions.characterId, insertMessage.characterId));

    if (session) {
      await this.updateSessionLastMessage(session.id);
    }

    return message;
  }

  async clearMessages(characterId: number): Promise<void> {
    await db
      .delete(messages)
      .where(eq(messages.characterId, characterId));
  }

  // Existing character methods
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

  // Existing user methods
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

  // New chat session methods
  async createChatSession(insertSession: InsertChatSession): Promise<ChatSession> {
    const [session] = await db
      .insert(chatSessions)
      .values(insertSession)
      .returning();
    return session;
  }

  async getChatSessions(userId: number): Promise<(ChatSession & { character: Character })[]> {
    return await db
      .select({
        id: chatSessions.id,
        characterId: chatSessions.characterId,
        userId: chatSessions.userId,
        lastMessageTimestamp: chatSessions.lastMessageTimestamp,
        createdAt: chatSessions.createdAt,
        character: characters
      })
      .from(chatSessions)
      .where(eq(chatSessions.userId, userId))
      .leftJoin(characters, eq(chatSessions.characterId, characters.id))
      .orderBy(desc(chatSessions.lastMessageTimestamp));
  }

  async updateSessionLastMessage(sessionId: number): Promise<void> {
    await db
      .update(chatSessions)
      .set({ lastMessageTimestamp: new Date() })
      .where(eq(chatSessions.id, sessionId));
  }

  // New profile methods
  async updateUserProfile(userId: number, profile: UpdateProfile): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set(profile)
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  async getUserProfile(userId: number): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId));
    return user;
  }
}

export const storage = new DatabaseStorage();

interface UpdateProfile {
  [key: string]: any;
}