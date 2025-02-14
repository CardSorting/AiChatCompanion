import { useQuery } from "@tanstack/react-query";
import { MessageList } from "@/components/chat/message-list";
import { MessageInput } from "@/components/chat/message-input";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { UserList } from "@/components/chat/user-list";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Message, Character } from "@shared/schema";
import { useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { PageSEO } from "@/components/seo/page-seo";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/hooks/use-auth";
import { useChatWebSocket } from "@/hooks/use-chat-websocket";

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
  const { connected } = useChatWebSocket(characterId);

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
    if (!connected) {
      toast({
        variant: "destructive",
        title: "Connection Error",
        description: "You are currently offline. Please check your connection and try again.",
      });
      return;
    }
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

  useEffect(() => {
    if (!authLoading && !user) {
      setLocation("/auth");
    }
  }, [authLoading, user, setLocation]);

  if (authLoading || !user) {
    return null;
  }

  const LoadingState = () => (
    <div className="flex h-screen">
      <ChatSidebar currentCharacterId={characterId} />
      <div className="flex-1 flex items-center justify-center bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="text-muted-foreground animate-pulse">Loading...</div>
      </div>
    </div>
  );

  if (characterLoading || messagesLoading) {
    return <LoadingState />;
  }

  if (!character) {
    setLocation("/characters");
    return null;
  }

  return (
    <>
      <PageSEO
        title={`Chat with ${character?.characterName} | AI Character Chat`}
        description={`Have an interactive conversation with ${character?.characterName}. ${character?.description || ''}`}
        type="article"
        canonicalPath={`/chat/${characterId}`}
      />
      <div className="h-screen flex">
        <ChatSidebar currentCharacterId={characterId} />
        <main className="flex-1 flex flex-col min-w-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <header className="h-14 px-4 border-b flex items-center gap-3 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="flex-1 min-w-0">
              <h1 className="text-lg font-semibold truncate">{character?.characterName}</h1>
              <p className="text-sm text-muted-foreground truncate">{character?.description || 'AI Character'}</p>
            </div>
          </header>
          <ScrollArea 
            className="flex-1 px-2" 
            ref={chatContainerRef}
            scrollHideDelay={100}
          >
            <MessageList 
              messages={messages || []} 
              isLoading={messagesLoading}
              characterName={character?.characterName || ''}
            />
          </ScrollArea>
          <div className="p-4 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <MessageInput 
              onSend={handleSend}
              isLoading={messageMutation.isPending}
            />
          </div>
        </main>
        <UserList />
      </div>
    </>
  );
}