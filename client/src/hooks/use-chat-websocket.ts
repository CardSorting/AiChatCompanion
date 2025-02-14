import { useEffect, useCallback, useState } from 'react';
import { useAuth } from './use-auth';
import { useToast } from './use-toast';
import { queryClient } from '@/lib/queryClient';
import type { Message } from '@shared/schema';

interface ChatWebSocketHook {
  connected: boolean;
}

export function useChatWebSocket(characterId?: number): ChatWebSocketHook {
  const { user } = useAuth();
  const { toast } = useToast();
  const [connected, setConnected] = useState(false);

  const handleNewMessage = useCallback((message: Message) => {
    // Only update messages for the current character's chat
    if (message.characterId === characterId) {
      queryClient.setQueryData<Message[]>(
        ['/api/messages', characterId, user?.id],
        (oldMessages) => {
          if (!oldMessages) return [message];
          return [...oldMessages, message];
        }
      );

      // Also invalidate chat sessions to update last message timestamp
      queryClient.invalidateQueries({
        queryKey: ['/api/chat-sessions', user?.id],
      });
    }
  }, [characterId, user?.id]);

  useEffect(() => {
    if (!user) return;

    let ws: WebSocket | null = null;
    let heartbeatInterval: NodeJS.Timeout | null = null;
    let reconnectTimeout: NodeJS.Timeout | null = null;
    let reconnectAttempts = 0;
    const MAX_RECONNECT_ATTEMPTS = 5;

    const connect = () => {
      const origin = window.location.origin;
      if (!origin) {
        console.error('Failed to get origin from window.location');
        return;
      }

      const wsProtocol = origin.startsWith('https') ? 'wss:' : 'ws:';
      const wsOrigin = origin.replace(/^http(s)?:/, wsProtocol);
      const wsUrl = `${wsOrigin}/ws`;

      try {
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          console.log('WebSocket connected successfully');
          setConnected(true);
          reconnectAttempts = 0;

          heartbeatInterval = setInterval(() => {
            if (ws?.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'pong' }));
            }
          }, 30000);
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'ping') {
              ws?.send(JSON.stringify({ type: 'pong' }));
            } else if (data.type === 'new_message' && data.message) {
              handleNewMessage(data.message);
            }
          } catch (error) {
            console.error('WebSocket message parsing error:', error);
          }
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          setConnected(false);
          if (reconnectAttempts === 0) {
            toast({
              variant: "destructive",
              title: "Connection Error",
              description: "Failed to connect to chat server. Some features may be limited.",
            });
          }
        };

        ws.onclose = () => {
          console.log('WebSocket connection closed');
          setConnected(false);
          if (heartbeatInterval) {
            clearInterval(heartbeatInterval);
            heartbeatInterval = null;
          }

          if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
            const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
            reconnectAttempts++;
            console.log(`Attempting to reconnect in ${delay}ms (attempt ${reconnectAttempts})`);
            reconnectTimeout = setTimeout(connect, delay);
          } else {
            console.log('Max reconnection attempts reached');
            toast({
              variant: "destructive",
              title: "Connection Lost",
              description: "Could not reconnect to the chat server. Please refresh the page.",
            });
          }
        };

      } catch (error) {
        console.error('WebSocket connection error:', error);
        setConnected(false);
        toast({
          variant: "destructive",
          title: "Connection Error",
          description: "Failed to connect to chat server. Some features may be limited.",
        });
      }
    };

    connect();

    return () => {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.close();
      }
      if (heartbeatInterval) {
        clearInterval(heartbeatInterval);
      }
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
      }
    };
  }, [user, toast, handleNewMessage]);

  return {
    connected,
  };
}