import { z } from "zod";

export interface GenerateCharacterCommand {
  type: 'GenerateCharacter';
  payload: {
    userName: string;
    preferences?: {
      personality?: string;
      background?: string;
      genre?: string;
    };
  };
}

export const generateCharacterCommandSchema = z.object({
  type: z.literal('GenerateCharacter'),
  payload: z.object({
    userName: z.string().min(1),
    preferences: z.object({
      personality: z.string().optional(),
      background: z.string().optional(),
      genre: z.string().optional(),
    }).optional(),
  }),
});

export type GenerateCharacterCommandHandler = {
  execute(command: GenerateCharacterCommand): Promise<void>;
};
