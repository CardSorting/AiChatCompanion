import { type ConfigureCharacterRequest } from "@shared/schema";
import { z } from "zod";

// Define a schema for the API response
const characterResponseSchema = z.object({
  characterName: z.string(),
  background: z.string().optional(),
  personality: z.string().optional(),
  goals: z.string().optional(),
  relationships: z.string().optional(),
});

export class CharacterParser {
  static cleanContent(content: string): string {
    // Remove markdown code blocks if present
    const codeBlockMatch = content.match(/```json\n?(.*)\n?```/s);
    if (codeBlockMatch) {
      return codeBlockMatch[1].trim();
    }
    return content.trim();
  }

  static parseCharacter(content: string): Partial<ConfigureCharacterRequest> {
    try {
      const cleanedContent = this.cleanContent(content);
      const parsedData = JSON.parse(cleanedContent);
      
      // Validate the parsed data against our schema
      const validatedData = characterResponseSchema.parse(parsedData);
      
      return {
        characterName: validatedData.characterName,
        background: validatedData.background,
        personality: validatedData.personality,
        goals: validatedData.goals,
        relationships: validatedData.relationships,
      };
    } catch (error) {
      console.error("Failed to parse character data:", content);
      console.error("Parse error:", error);
      throw new Error("Failed to parse character data. Please try again.");
    }
  }
}
