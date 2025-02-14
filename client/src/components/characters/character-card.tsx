import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { type Character } from "@shared/schema";
import { Book, Heart, Target, Users, MessageCircle } from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

interface CharacterCardProps {
  character: Character;
}

export function CharacterCard({ character }: CharacterCardProps) {
  const [_, setLocation] = useLocation();
  const { toast } = useToast();

  const handleChatClick = () => {
    setLocation(`/chat/${character.id}`);
    toast({
      title: "Character selected",
      description: "Starting chat with " + character.characterName,
    });
  };

  return (
    <Card className="h-full flex flex-col transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
      <CardHeader>
        <div className="space-y-1">
          <h3 className="text-2xl font-semibold tracking-tight">{character.characterName}</h3>
          <p className="text-sm text-muted-foreground">Created by {character.userName}</p>
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-4">
        {character.background && (
          <div className="flex items-start gap-2 group">
            <Book className="h-4 w-4 mt-1 text-primary shrink-0 group-hover:scale-110 transition-transform" />
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Background</p>
              <p className="text-sm line-clamp-3">{character.background}</p>
            </div>
          </div>
        )}
        {character.personality && (
          <div className="flex items-start gap-2 group">
            <Heart className="h-4 w-4 mt-1 text-primary shrink-0 group-hover:scale-110 transition-transform" />
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Personality</p>
              <p className="text-sm line-clamp-3">{character.personality}</p>
            </div>
          </div>
        )}
        {character.goals && (
          <div className="flex items-start gap-2 group">
            <Target className="h-4 w-4 mt-1 text-primary shrink-0 group-hover:scale-110 transition-transform" />
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Goals</p>
              <p className="text-sm line-clamp-3">{character.goals}</p>
            </div>
          </div>
        )}
        {character.relationships && (
          <div className="flex items-start gap-2 group">
            <Users className="h-4 w-4 mt-1 text-primary shrink-0 group-hover:scale-110 transition-transform" />
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Relationships</p>
              <p className="text-sm line-clamp-3">{character.relationships}</p>
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button 
          className="w-full"
          onClick={handleChatClick}
          aria-label={`Start chat with ${character.characterName}`}
        >
          <MessageCircle className="h-4 w-4 mr-2" />
          Chat Now
        </Button>
      </CardFooter>
    </Card>
  );
}