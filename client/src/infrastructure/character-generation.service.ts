import type { GenerateCharacterCommandHandler, GenerateCharacterCommand } from "@shared/domain/commands/generate-character.command";
import type { GetCharacterQueryHandler, GetCharacterQuery } from "@shared/domain/queries/get-character.query";
import type { Character, CreateCharacterCommand, CharacterProfile } from "@shared/domain/entities/character";
import type { CharacterGeneratedEvent, CharacterGeneratedEventHandler } from "@shared/domain/events/character-generated.event";

export class CharacterGenerationService implements GenerateCharacterCommandHandler, GetCharacterQueryHandler {
  private readonly API_URL = "https://openrouter.ai/api/v1/chat/completions";
  private readonly eventHandlers: CharacterGeneratedEventHandler[] = [];

  constructor(private readonly apiKey: string) {}

  async execute(command: GenerateCharacterCommand): Promise<void> {
    try {
      const response = await fetch(this.API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
          'HTTP-Referer': window.location.origin,
          'X-Title': 'Chat App',
        },
        body: JSON.stringify({
          model: "sophosympatheia/rogue-rose-103b-v0.2:free",
          messages: [
            {
              role: "system",
              content: this.buildPrompt(command.payload)
            }
          ],
          temperature: 0.8,
          max_tokens: 1000,
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.statusText}`);
      }

      const aiResponse = await response.json();
      const character = await this.processApiResponse(aiResponse, command.payload.userName);

      await this.emitCharacterGenerated({
        type: 'CharacterGenerated',
        payload: {
          character,
          timestamp: new Date()
        }
      });

    } catch (error) {
      console.error('Error generating character:', error);
      throw error;
    }
  }

  private buildPrompt(payload: GenerateCharacterCommand['payload']): string {
    const promptParts = [
      `Generate a detailed character profile for a conversation partner who will interact with ${payload.userName}.`,
      payload.preferences?.personality && `Personality traits: ${payload.preferences.personality}`,
      payload.preferences?.background && `Background context: ${payload.preferences.background}`,
      payload.preferences?.genre && `Genre/Setting: ${payload.preferences.genre}`,
      `Format the response as a JSON object with the following fields:
       - characterName: A unique and fitting name
       - background: Detailed background story
       - personality: Key personality traits and behaviors
       - goals: Current motivations and aspirations
       - relationships: Key relationships and social connections`
    ].filter(Boolean);

    return promptParts.join('\n\n');
  }

  private async processApiResponse(response: any, userName: string): Promise<Character> {
    try {
      const content = response.choices[0].message.content;
      const parsedContent = JSON.parse(content);

      const characterData: CreateCharacterCommand = {
        characterName: parsedContent.characterName,
        userName,
        systemPrompt: this.buildSystemPrompt(parsedContent),
        background: parsedContent.background,
        personality: parsedContent.personality,
        goals: parsedContent.goals,
        relationships: parsedContent.relationships,
        description: this.buildDescription(parsedContent)
      };

      // Here we would typically call the character repository to save the character
      // For now, we'll make an API call to create the character
      const result = await fetch('/api/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(characterData)
      });

      if (!result.ok) {
        throw new Error('Failed to save character');
      }

      return await result.json();
    } catch (error) {
      console.error('Error processing API response:', error);
      throw new Error('Failed to process character generation response');
    }
  }

  private buildSystemPrompt(data: any): string {
    return `You are ${data.characterName}, a unique individual with the following traits:

Background: ${data.background}

Personality: ${data.personality}

Goals & Motivations: ${data.goals}

Key Relationships: ${data.relationships}

Remember to stay in character and maintain consistency with these traits in all interactions.`;
  }

  private buildDescription(data: any): string {
    return `${data.characterName} is a complex individual with ${data.personality}. 
    Coming from ${data.background}, they are driven by ${data.goals} while maintaining 
    ${data.relationships}.`;
  }

  registerEventHandler(handler: CharacterGeneratedEventHandler) {
    this.eventHandlers.push(handler);
  }

  private async emitCharacterGenerated(event: CharacterGeneratedEvent) {
    await Promise.all(
      this.eventHandlers.map(handler => handler.handle(event))
    );
  }
}