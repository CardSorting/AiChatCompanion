import { useQuery } from "@tanstack/react-query";
import { type Config } from "@shared/schema";
import { CharacterCard } from "@/components/characters/character-card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Plus } from "lucide-react";

export default function Characters() {
  const { data: characters, isLoading } = useQuery<Config[]>({
    queryKey: ["/api/characters"],
  });

  if (isLoading) {
    return (
      <div className="container py-8">
        <div className="text-center text-muted-foreground">Loading characters...</div>
      </div>
    );
  }

  return (
    <div className="container py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Characters</h1>
          <p className="text-muted-foreground">Browse and chat with unique characters</p>
        </div>
        <Link href="/">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Create Character
          </Button>
        </Link>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {characters?.map((character) => (
          <CharacterCard key={character.id} character={character} />
        ))}
      </div>
    </div>
  );
}
