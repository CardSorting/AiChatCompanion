import { z } from "zod";
import type { Character } from "../entities/character";

export interface GetCharacterQuery {
  type: 'GetCharacter';
  payload: {
    id: number;
  };
}

export const getCharacterQuerySchema = z.object({
  type: z.literal('GetCharacter'),
  payload: z.object({
    id: z.number().positive(),
  }),
});

export type GetCharacterQueryHandler = {
  execute(query: GetCharacterQuery): Promise<Character>;
};
