import { z } from "zod";

export interface Character {
  id: number;
  characterName: string;
  userName: string;
  systemPrompt: string;
  background: string;
  personality: string;
  goals: string;
  relationships: string;
  description: string;
  createdAt: Date;
}

export const characterSchema = z.object({
  id: z.number(),
  characterName: z.string().min(1, "Character name is required"),
  userName: z.string().min(1, "User name is required"),
  systemPrompt: z.string(),
  background: z.string(),
  personality: z.string(),
  goals: z.string(),
  relationships: z.string(),
  description: z.string(),
  createdAt: z.date()
});

// For creating new characters
export const createCharacterSchema = characterSchema.omit({ 
  id: true,
  createdAt: true 
});

export type CreateCharacterCommand = z.infer<typeof createCharacterSchema>;

// Value Objects
export interface CharacterProfile {
  background: string;
  personality: string;
  goals: string;
  relationships: string;
}

export interface CharacterState {
  isActive: boolean;
  lastInteractionAt: Date;
  messageCount: number;
}

// Domain Events
export interface CharacterCreatedEvent {
  characterId: number;
  timestamp: Date;
  profile: CharacterProfile;
}

export interface CharacterUpdatedEvent {
  characterId: number;
  timestamp: Date;
  changes: Partial<CharacterProfile>;
}

// Domain Service Interfaces
export interface CharacterRepository {
  save(character: Character): Promise<Character>;
  findById(id: number): Promise<Character | null>;
  findByName(name: string): Promise<Character | null>;
  update(id: number, changes: Partial<Character>): Promise<Character>;
  delete(id: number): Promise<void>;
}

export interface CharacterFactory {
  create(command: CreateCharacterCommand): Promise<Character>;
  createFromTemplate(templateId: string, userName: string): Promise<Character>;
}
