import { useQuery } from "@tanstack/react-query";
import { MessageList } from "@/components/chat/message-list";
import { MessageInput } from "@/components/chat/message-input";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Message, Character } from "@shared/schema";
import { useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";

interface ChatProps {
  params: {
    id: string;
  }
}

export default function Chat({ params }: ChatProps) {
  const { toast } = useToast();
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [_, setLocation] = useLocation();
  const characterId = parseInt(params.id);

  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ["/api/messages", characterId],
    queryFn: () => fetch(`/api/messages/${characterId}`).then(res => res.json()),
    enabled: !isNaN(characterId),
  });

  const { data: character, isLoading: characterLoading } = useQuery<Character>({
    queryKey: ["/api/characters", characterId],
    queryFn: () => fetch(`/api/characters/${characterId}`).then(res => res.json()),
    enabled: !isNaN(characterId),
  });

  const messageMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest("POST", "/api/messages", { 
        content,
        characterId 
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages", characterId] });
      queryClient.invalidateQueries({ queryKey: ["/api/chat-sessions"] });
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

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  if (characterLoading || messagesLoading) {
    return (
      <div className="min-h-screen bg-background p-4 flex">
        <ChatSidebar currentCharacterId={characterId} />
        <div className="flex-1 p-4">
          <Card className="w-full h-full flex items-center justify-center">
            <div className="text-center text-muted-foreground">Loading...</div>
          </Card>
        </div>
      </div>
    );
  }

  if (!character) {
    setLocation("/characters");
    return null;
  }

  return (
    <div className="min-h-screen bg-background p-4 flex">
      <ChatSidebar currentCharacterId={characterId} />
      <div className="flex-1 p-4">
        <Card className="h-[calc(100vh-8rem)]">
          <div className="flex flex-col h-full">
            <div className="p-4 border-b">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-lg font-semibold">{character.characterName}</h2>
                  <p className="text-sm text-muted-foreground">Chatting with {character.userName}</p>
                </div>
                <button
                  onClick={() => setLocation("/characters")}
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
    </div>
  );
}