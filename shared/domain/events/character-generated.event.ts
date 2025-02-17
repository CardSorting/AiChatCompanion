import type { Character } from "../entities/character";

export interface CharacterGeneratedEvent {
  type: 'CharacterGenerated';
  payload: {
    character: Character;
    timestamp: Date;
  };
}

export type CharacterGeneratedEventHandler = {
  handle(event: CharacterGeneratedEvent): Promise<void>;
};
