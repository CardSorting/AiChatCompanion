interface Character {
  id: number;
  characterName: string;
  description: string;
  avatarUrl?: string;
  createdAt: string;
}

export function generateCharacterSchema(character: Character) {
  return {
    "@type": "Person",
    "name": character.characterName,
    "description": character.description,
    "image": character.avatarUrl,
    "dateCreated": character.createdAt,
  };
}

export function generateChatSchema(character: Character) {
  return {
    "@type": "SoftwareApplication",
    "name": `Chat with ${character.characterName}`,
    "applicationCategory": "ChatApplication",
    "description": `Interactive AI chat experience with ${character.characterName}. ${character.description}`,
    "offers": {
      "@type": "Offer",
      "availability": "http://schema.org/InStock",
      "price": "0",
      "priceCurrency": "USD"
    },
    "character": generateCharacterSchema(character)
  };
}

export function generateCharacterListSchema(characters: Character[]) {
  return {
    "@type": "ItemList",
    "itemListElement": characters.map((character, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "item": generateCharacterSchema(character)
    }))
  };
}
