import { useQuery, useMutation } from "@tanstack/react-query";
import { MessageList } from "@/components/chat/message-list";
import { MessageInput } from "@/components/chat/message-input";
import { ConfigureCharacter } from "@/components/chat/configure-character";
import { CharacterSelector } from "@/components/chat/character-selector";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Message, ConfigureCharacterRequest, Config } from "@shared/schema";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";

export default function Chat() {
  const { toast } = useToast();
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [location] = useLocation();
  const [showCharacterSelector, setShowCharacterSelector] = useState(false);
  const isNewCharacter = location.includes("?new=true");

  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({ 
    queryKey: ["/api/messages"],
    staleTime: 0,
  });

  const { data: config, isLoading: configLoading } = useQuery<null | Config>({
    queryKey: ["/api/config"],
    staleTime: 0,
  });

  const { data: characters, isLoading: charactersLoading } = useQuery<Config[]>({
    queryKey: ["/api/characters"]
  });

  const configMutation = useMutation({
    mutationFn: async (data: ConfigureCharacterRequest) => {
      const res = await apiRequest("POST", "/api/config", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/config"] });
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
      setShowCharacterSelector(false);
      toast({
        title: "Character selected",
        description: "You can now start chatting!",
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

  const messageMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest("POST", "/api/messages", { content });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to send message",
      });
    },
  });

  const handleSend = (content: string) => {
    messageMutation.mutate(content);
  };

  const handleConfigSubmit = (data: ConfigureCharacterRequest) => {
    configMutation.mutate(data);
  };

  const handleCharacterSelect = (character: Config) => {
    configMutation.mutate({
      characterName: character.characterName,
      userName: "User",
      background: character.background ?? undefined,
      personality: character.personality ?? undefined,
      goals: character.goals ?? undefined,
      relationships: character.relationships ?? undefined,
    });
  };

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  if (configLoading || messagesLoading || charactersLoading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8 flex items-center justify-center">
        <Card className="w-full max-w-md p-8">
          <div className="text-center text-muted-foreground">Loading...</div>
        </Card>
      </div>
    );
  }

  // Show character creation form when ?new=true or when no config exists
  if (!config || isNewCharacter) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="container max-w-4xl mx-auto space-y-8">
          <div className="text-center">
            <h1 className="text-3xl font-bold mb-2">Create Your Character</h1>
            <p className="text-muted-foreground">Design a unique character for your conversation</p>
          </div>

          <ConfigureCharacter 
            onSubmit={handleConfigSubmit}
            isLoading={configMutation.isPending}
          />
        </div>
      </div>
    );
  }

  // Show character selector when changing characters
  if (showCharacterSelector) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="container max-w-4xl mx-auto">
          <CharacterSelector
            characters={characters}
            onSelectCharacter={handleCharacterSelect}
            onSubmitNewCharacter={handleConfigSubmit}
            isLoading={configMutation.isPending}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background p-4 md:p-8">
      <Card className="mx-auto max-w-4xl h-[calc(100vh-8rem)]">
        <div className="flex flex-col h-full">
          <div className="p-4 border-b">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-lg font-semibold">{config.characterName}</h2>
                <p className="text-sm text-muted-foreground">Chatting with {config.userName}</p>
              </div>
              <button
                onClick={() => setShowCharacterSelector(true)}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Change Character
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4" ref={chatContainerRef}>
            <MessageList 
              messages={messages || []} 
              isLoading={messagesLoading}
            />
          </div>
          <div className="p-4 border-t">
            <MessageInput 
              onSend={handleSend}
              isLoading={messageMutation.isPending}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}