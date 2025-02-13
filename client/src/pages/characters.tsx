import { useQuery } from "@tanstack/react-query";
import { type Config } from "@shared/schema";
import { CharacterCard } from "@/components/characters/character-card";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { Wand2 } from "lucide-react";

export default function Characters() {
  const [_, setLocation] = useLocation();
  const { data: characters, isLoading } = useQuery<Config[]>({
    queryKey: ["/api/characters"],
  });

  const handleCreateCharacter = () => {
    // Navigate to chat page with a flag indicating new character creation
    setLocation("/chat?new=true");
  };

  if (isLoading) {
    return (
      <div className="container py-8">
        <div className="text-center text-muted-foreground">
          <div className="animate-pulse space-y-4">
            <div className="h-8 w-48 bg-muted rounded mx-auto" />
            <div className="h-4 w-64 bg-muted rounded mx-auto" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-96 bg-muted rounded" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-8 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold">Choose Your Character</h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Embark on unique conversations with these extraordinary characters, each with their own fascinating story to tell
        </p>
        <div className="flex items-center justify-center gap-4">
          <Button onClick={handleCreateCharacter}>
            <Wand2 className="h-4 w-4 mr-2" />
            Create Custom Character
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {characters?.map((character) => (
          <CharacterCard key={character.id} character={character} />
        ))}
      </div>

      <div className="text-center text-sm text-muted-foreground">
        <p>Want to create your own unique character? Use the button above to get started!</p>
      </div>
    </div>
  );
}