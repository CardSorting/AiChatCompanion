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
  const { service: ws } = useWebSocket();

  const { data: messages, isLoading } = useQuery<Message[]>({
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

  useEffect(() => {
    if (!ws) return;

    const handleMessage = (message: ChatMessage) => {
      if (message.type === 'message' && message.characterId === characterId) {
        queryClient.setQueryData<Message[]>(
          ["/api/messages", characterId, user?.id],
          (oldMessages) => {
            if (!oldMessages) return [message.data];
            return [...oldMessages, message.data];
          }
        );
      }
    };

    // Use the WebSocket service's onMessage method instead of addEventListener
    ws.onMessage(handleMessage);

    return () => {
      // Cleanup is handled by the WebSocket service
    };
  }, [ws, characterId, queryClient, user?.id]);

  return {
    messages: messages || [],
    isLoading,
  };
}