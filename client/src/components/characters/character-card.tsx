import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { type Config } from "@shared/schema";
import { Book, Heart, Target, Users, MessageCircle } from "lucide-react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface CharacterCardProps {
  character: Config;
}

export function CharacterCard({ character }: CharacterCardProps) {
  const [_, setLocation] = useLocation();
  const { toast } = useToast();

  const configMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/config", {
        characterName: character.characterName,
        userName: "User", // Default user name
        background: character.background ?? undefined,
        personality: character.personality ?? undefined,
        goals: character.goals ?? undefined,
        relationships: character.relationships ?? undefined,
      });
      return res.json();
    },
    onSuccess: (data) => {
      // Navigate to the chat page with the character's ID
      setLocation(`/chat/${data.id}`);
      toast({
        title: "Character selected",
        description: "Starting chat with " + character.characterName,
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to select character",
      });
    },
  });

  const handleChatClick = () => {
    configMutation.mutate();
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
          disabled={configMutation.isPending}
        >
          <MessageCircle className="h-4 w-4 mr-2" />
          {configMutation.isPending ? "Starting Chat..." : "Chat Now"}
        </Button>
      </CardFooter>
    </Card>
  );
}