import { type Config } from "@shared/schema";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfigureCharacter } from "./configure-character";
import { useState } from "react";
import { Wand2, ArrowLeft } from "lucide-react";

interface CharacterSelectorProps {
  characters?: Config[];
  onSelectCharacter: (character: Config) => void;
  onSubmitNewCharacter: (data: any) => void;
  isLoading: boolean;
}

export function CharacterSelector({
  characters,
  onSelectCharacter,
  onSubmitNewCharacter,
  isLoading,
}: CharacterSelectorProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);

  if (showCreateForm) {
    return (
      <div className="space-y-6">
        <div className="flex items-center">
          <Button
            variant="ghost"
            className="mr-2"
            onClick={() => setShowCreateForm(false)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Characters
          </Button>
        </div>
        <ConfigureCharacter
          onSubmit={onSubmitNewCharacter}
          isLoading={isLoading}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Choose a Character</h2>
        <Button onClick={() => setShowCreateForm(true)}>
          <Wand2 className="h-4 w-4 mr-2" />
          Create New
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {characters?.map((character) => (
          <Card
            key={character.id}
            className="cursor-pointer hover:shadow-lg transition-shadow"
            onClick={() => onSelectCharacter(character)}
          >
            <CardHeader>
              <h3 className="text-xl font-semibold">{character.characterName}</h3>
              <p className="text-sm text-muted-foreground line-clamp-3">
                {character.background}
              </p>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
