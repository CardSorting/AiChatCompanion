import { PageSEO, generateCharacterSchema } from "./page-seo";

interface CharacterSEOProps {
  character: {
    name: string;
    description: string;
    image?: string;
    dateCreated?: string;
  };
  breadcrumbs?: Array<{ name: string; item: string }>;
}

export function CharacterSEO({ character, breadcrumbs }: CharacterSEOProps) {
  const defaultBreadcrumbs = [
    { name: "Home", item: "/" },
    { name: "Characters", item: "/characters" },
    { name: character.name, item: `/characters/${character.name.toLowerCase()}` }
  ];

  return (
    <PageSEO
      title={`${character.name} - MatrixMingle`}
      description={`Chat with ${character.name} on MatrixMingle. ${character.description.slice(0, 150)}...`}
      image={character.image}
      type="character"
      keywords={[
        "AI character",
        "virtual companion",
        character.name,
        "AI chat",
        "interactive character",
        "AI conversation",
        "MatrixMingle"
      ]}
      breadcrumbs={breadcrumbs || defaultBreadcrumbs}
      schema={generateCharacterSchema(character)}
      author="MatrixMingle"
      publishedTime={character.dateCreated}
    />
  );
}