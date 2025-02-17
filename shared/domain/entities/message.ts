import { z } from "zod";

export interface Message {
  id: number;
  content: string;
  role: "user" | "assistant";
  characterId: number;
  userId: number | null;
  createdAt: Date;
}

export const messageSchema = z.object({
  id: z.number(),
  content: z.string(),
  role: z.enum(["user", "assistant"]),
  characterId: z.number(),
  userId: z.number().nullable(),
  createdAt: z.date()
});

export type CreateMessageCommand = Omit<Message, "id" | "createdAt">;
export type MessageQuery = {
  characterId: number;
  limit?: number;
  offset?: number;
};
