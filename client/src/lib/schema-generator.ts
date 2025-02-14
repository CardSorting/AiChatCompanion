interface Character {
  id: number;
  characterName: string;
  description?: string;
  background?: string;
  personality?: string;
  goals?: string;
  relationships?: string;
  userName: string;
  createdAt: string;
}

function generateDescription(character: Character): string {
  const parts = [];
  if (character.description) {
    parts.push(character.description);
  } else {
    if (character.background) parts.push(character.background);
    if (character.personality) parts.push(`Personality: ${character.personality}`);
    if (character.goals) parts.push(`Goals: ${character.goals}`);
  }
  return parts.join(' ') || `Chat with ${character.characterName}, a unique AI personality.`;
}

export function generateCharacterSchema(character: Character) {
  return {
    "@type": "Person",
    "@context": "https://schema.org",
    "name": character.characterName,
    "description": generateDescription(character),
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `/characters/${character.id}`
    },
    "knowsAbout": [
      "Artificial Intelligence",
      "Conversation",
      "Character Roleplay"
    ],
    "creator": {
      "@type": "Organization",
      "name": "AI Character Chat"
    }
  };
}

export function generateChatSchema(character: Character) {
  return {
    "@type": "SoftwareApplication",
    "@context": "https://schema.org",
    "name": `Chat with ${character.characterName}`,
    "applicationCategory": "ChatApplication",
    "description": generateDescription(character),
    "operatingSystem": "Any",
    "offers": {
      "@type": "Offer",
      "availability": "http://schema.org/InStock",
      "price": "0",
      "priceCurrency": "USD"
    },
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": "4.8",
      "ratingCount": "100"
    },
    "character": generateCharacterSchema(character),
    "breadcrumb": {
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "item": {
            "@id": "/",
            "name": "Home"
          }
        },
        {
          "@type": "ListItem",
          "position": 2,
          "item": {
            "@id": "/characters",
            "name": "Characters"
          }
        },
        {
          "@type": "ListItem",
          "position": 3,
          "item": {
            "@id": `/chat/${character.id}`,
            "name": `Chat with ${character.characterName}`
          }
        }
      ]
    }
  };
}

export function generateCharacterListSchema(characters: Character[]) {
  return {
    "@type": "ItemList",
    "@context": "https://schema.org",
    "itemListElement": characters.map((character, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "item": generateCharacterSchema(character)
    })),
    "numberOfItems": characters.length,
    "itemListOrder": "Ascending",
    "name": "AI Character List",
    "description": "Browse our collection of unique AI characters available for chat interactions"
  };
}