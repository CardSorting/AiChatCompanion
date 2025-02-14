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
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/hooks/use-auth";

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
  const { user, isLoading: authLoading } = useAuth();

  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ["/api/messages", characterId, user?.id],
    queryFn: () => fetch(`/api/messages/${characterId}`).then(res => {
      if (!res.ok) {
        throw new Error('Unauthorized access to chat');
      }
      return res.json();
    }),
    enabled: !isNaN(characterId) && !!user,
    retry: false,
    gcTime: 0
  });

  const { data: character, isLoading: characterLoading } = useQuery<Character>({
    queryKey: ["/api/characters", characterId, user?.id],
    queryFn: () => fetch(`/api/characters/${characterId}`).then(res => {
      if (!res.ok) {
        throw new Error('Character not found or access denied');
      }
      return res.json();
    }),
    enabled: !isNaN(characterId) && !!user,
    retry: false,
    gcTime: 0
  });

  const messageMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest("POST", "/api/messages", { 
        content,
        characterId 
      });
      if (!res.ok) {
        throw new Error('Failed to send message');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages", characterId, user?.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/chat-sessions", user?.id] });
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
    if (chatContainerRef.current && messages?.length) {
      const scrollContainer = chatContainerRef.current;
      scrollContainer.scrollTo({
        top: scrollContainer.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages?.length]);

  // Wait for auth state to be loaded before redirecting
  useEffect(() => {
    if (!authLoading && !user) {
      setLocation("/auth");
    }
  }, [authLoading, user, setLocation]);

  // Show loading state while checking auth
  if (authLoading) {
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

  if (!user) {
    return null;
  }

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
        description={`Have an interactive conversation with ${character.characterName}. ${character.description || ''}`}
        type="article"
        canonicalPath={`/chat/${characterId}`}
      />
      <div className="min-h-screen bg-background">
        <div className="flex h-[100dvh] flex-col md:flex-row">
          <ChatSidebar currentCharacterId={characterId} />
          <main className="flex-1 flex flex-col">
            <div className="border-b px-4 py-3 flex items-center gap-2 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
              <div className="flex-1">
                <h2 className="text-lg font-semibold leading-none">{character.characterName}</h2>
                <p className="text-sm text-muted-foreground mt-1">Chat session with {character.userName}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLocation("/characters")}
                className="shrink-0"
              >
                Change Character
              </Button>
            </div>
            <div className="flex-1 flex flex-col relative">
              <ScrollArea 
                className="flex-1 p-4" 
                ref={chatContainerRef}
                scrollHideDelay={100}
              >
                <MessageList 
                  messages={messages || []} 
                  isLoading={messagesLoading}
                />
              </ScrollArea>
              <div className="sticky bottom-0 p-4 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                <MessageInput 
                  onSend={handleSend}
                  isLoading={messageMutation.isPending}
                />
              </div>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}