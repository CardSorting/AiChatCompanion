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
import { PageSEO } from "@/components/seo/page-seo";
import { generateChatSchema } from "@/lib/schema-generator";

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
      <div className="min-h-screen bg-background">
        <div className="flex h-screen flex-col md:flex-row">
          <ChatSidebar currentCharacterId={characterId} />
          <div className="flex-1 p-4">
            <Card className="w-full h-full flex items-center justify-center">
              <div className="text-center text-muted-foreground">Loading...</div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  if (!character) {
    setLocation("/characters");
    return null;
  }

  return (
    <>
      <PageSEO
        title={`Chat with ${character.characterName} | AI Character Chat`}
        description={`Have an interactive conversation with ${character.characterName}. ${character.description}`}
        type="article"
        schema={generateChatSchema(character)}
        canonicalPath={`/chat/${characterId}`}
      />
      <div className="min-h-screen bg-background">
        <div className="flex h-screen flex-col md:flex-row">
          <ChatSidebar currentCharacterId={characterId} />
          <div className="flex-1 flex flex-col">
            <div className="border-b p-4 flex items-center gap-2">
              <div className="flex-1">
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
            <div className="flex-1 p-4 overflow-hidden">
              <div className="h-full flex flex-col">
                <div className="flex-1 overflow-y-auto" ref={chatContainerRef}>
                  <MessageList 
                    messages={messages || []} 
                    isLoading={messagesLoading}
                  />
                </div>
                <div className="pt-4">
                  <MessageInput 
                    onSend={handleSend}
                    isLoading={messageMutation.isPending}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}