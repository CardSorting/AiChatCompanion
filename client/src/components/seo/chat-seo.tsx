import { PageSEO } from "./page-seo";

interface ChatSEOProps {
  character: {
    name: string;
    description: string;
    image?: string;
  };
  chatId?: string;
}

export function ChatSEO({ character, chatId }: ChatSEOProps) {
  const chatSchema = {
    "@type": "Conversation",
    "about": {
      "@type": "Character",
      "name": character.name,
      "description": character.description,
      "image": character.image
    },
    "identifier": chatId,
    "provider": {
      "@type": "Organization",
      "name": "MatrixMingle",
      "url": import.meta.env.VITE_SITE_URL
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `${import.meta.env.VITE_SITE_URL}/chat/${chatId}`
    },
    "potentialAction": {
      "@type": "CommunicateAction",
      "name": `Chat with ${character.name}`,
      "target": {
        "@type": "EntryPoint",
        "urlTemplate": `${import.meta.env.VITE_SITE_URL}/chat/${chatId}`
      }
    }
  };

  const breadcrumbs = [
    { name: "Home", item: "/" },
    { name: "Characters", item: "/characters" },
    { name: character.name, item: `/characters/${character.name.toLowerCase()}` },
    { name: "Chat", item: `/chat/${chatId}` }
  ];

  return (
    <PageSEO
      title={`Chat with ${character.name} - MatrixMingle`}
      description={`Have an interactive conversation with ${character.name} on MatrixMingle. Experience unique AI-powered character interactions and immersive storytelling.`}
      type="article"
      schema={chatSchema}
      keywords={[
        "AI chat",
        "character conversation",
        character.name,
        "interactive AI",
        "AI roleplay",
        "virtual companion",
        "AI storytelling",
        "real-time chat",
        "MatrixMingle"
      ]}
      breadcrumbs={breadcrumbs}
      author="MatrixMingle"
      noindex={!chatId} // Don't index empty chat pages
    />
  );
}