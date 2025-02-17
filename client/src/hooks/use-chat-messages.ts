import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useWebSocket } from "./use-websocket";
import { useEffect } from "react";
import type { Message } from "@shared/schema";
import { useAuth } from "./use-auth";

interface ChatMessage {
  type: 'message';
  data: Message;
  characterId: number;
}

export function useChatMessages(characterId: number) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const ws = useWebSocket();

  const { data: messages, isLoading } = useQuery<Message[]>({
    queryKey: ["/api/messages", characterId, user?.id],
    queryFn: () => fetch(`/api/messages/${characterId}`, {
      credentials: 'include' // Add credentials to include session cookies
    }).then(res => {
      if (!res.ok) {
        throw new Error('Unauthorized access to chat');
      }
      return res.json();
    }),
    enabled: !isNaN(characterId) && !!user,
    retry: false,
    gcTime: 0
  });

  useEffect(() => {
    if (!ws) return;

    const handleMessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as ChatMessage;
        if (data.type === 'message' && data.characterId === characterId) {
          queryClient.setQueryData<Message[]>(
            ["/api/messages", characterId, user?.id],
            (oldMessages) => {
              if (!oldMessages) return [data.data];
              return [...oldMessages, data.data];
            }
          );
        }
      } catch (error) {
        console.error('WebSocket message parsing error:', error);
      }
    };

    ws.addEventListener('message', handleMessage);
    return () => {
      ws.removeEventListener('message', handleMessage);
    };
  }, [ws, characterId, queryClient, user?.id]);

  return {
    messages: messages || [],
    isLoading,
  };
}