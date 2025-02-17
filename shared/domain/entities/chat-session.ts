import { z } from "zod";

export interface ChatSession {
  id: number;
  characterId: number;
  userId: number;
  lastMessageAt: Date;
}

export const chatSessionSchema = z.object({
  id: z.number(),
  characterId: z.number(),
  userId: z.number(),
  lastMessageAt: z.date()
});

export type CreateChatSessionCommand = Omit<ChatSession, "id" | "lastMessageAt">;
