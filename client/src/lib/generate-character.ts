import { ConfigureCharacterRequest } from "@shared/schema";

// the newest Anthropic model is "claude-3-5-sonnet-20241022" which was released October 22, 2024
const generateCharacter = async (name?: string): Promise<Partial<ConfigureCharacterRequest>> => {
  const prompt = `Generate a detailed fictional character with the following aspects:
${name ? `Their name is: ${name}` : "Include a creative character name"}

Please provide:
1. A rich backstory and origin (background)
2. Distinct personality traits and mannerisms
3. Clear goals and motivations
4. Key relationships and social connections

Format the response in JSON with these keys exactly:
{
  "characterName": "string",
  "background": "string - detailed backstory",
  "personality": "string - traits and mannerisms",
  "goals": "string - motivations and ambitions",
  "relationships": "string - key connections"
}`;

  const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OpenRouter API key not found. Please make sure VITE_OPENROUTER_API_KEY is set in your environment variables.");
  }

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
        "HTTP-Referer": window.location.origin || "http://localhost:3000",
        "X-Title": "Character Chat App",
      },
      body: JSON.stringify({
        model: "google/gemini-2.0-flash-001",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("OpenRouter API Error:", errorData);
      throw new Error(`Failed to generate character: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;

    try {
      return JSON.parse(content);
    } catch (parseError) {
      console.error("Failed to parse API response:", content);
      throw new Error("Failed to parse character data");
    }
  } catch (error) {
    console.error("Error generating character:", error);
    throw error;
  }
};

export default generateCharacter;