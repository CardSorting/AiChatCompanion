import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { type Config } from "@shared/schema";
import { Book, Heart, Target, Users } from "lucide-react";

interface CharacterCardProps {
  character: Config;
}

export function CharacterCard({ character }: CharacterCardProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="space-y-1">
          <h3 className="text-2xl font-semibold tracking-tight">{character.characterName}</h3>
          <p className="text-sm text-muted-foreground">Created by {character.userName}</p>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {character.background && (
          <div className="flex items-start gap-2">
            <Book className="h-4 w-4 mt-1 text-primary shrink-0" />
            <p className="text-sm line-clamp-3">{character.background}</p>
          </div>
        )}
        {character.personality && (
          <div className="flex items-start gap-2">
            <Heart className="h-4 w-4 mt-1 text-primary shrink-0" />
            <p className="text-sm line-clamp-3">{character.personality}</p>
          </div>
        )}
        {character.goals && (
          <div className="flex items-start gap-2">
            <Target className="h-4 w-4 mt-1 text-primary shrink-0" />
            <p className="text-sm line-clamp-3">{character.goals}</p>
          </div>
        )}
        {character.relationships && (
          <div className="flex items-start gap-2">
            <Users className="h-4 w-4 mt-1 text-primary shrink-0" />
            <p className="text-sm line-clamp-3">{character.relationships}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
