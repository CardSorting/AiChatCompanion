import { useEffect, useRef } from 'react';
import { useAuth } from './use-auth';
import { useToast } from './use-toast';

export function useWebSocket() {
  const { user } = useAuth();
  const { toast } = useToast();
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!user) {
      console.log('WebSocket: No authenticated user, skipping connection');
      return;
    }

    let reconnectTimeout: NodeJS.Timeout | null = null;
    let heartbeatInterval: NodeJS.Timeout | null = null;
    let reconnectAttempts = 0;
    const MAX_RECONNECT_ATTEMPTS = 5;

    const connect = () => {
      try {
        // Get the current host and protocol from window.location
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        const wsUrl = `${protocol}//${host}/ws`;

        console.log('WebSocket attempting connection to:', wsUrl);
        console.log('Current user:', user);
        console.log('Document cookie:', document.cookie);

        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          console.log('WebSocket connected successfully');
          reconnectAttempts = 0;

          // Start heartbeat after connection is established
          if (heartbeatInterval) {
            clearInterval(heartbeatInterval);
          }
          heartbeatInterval = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'pong' }));
            }
          }, 30000);
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            console.log('WebSocket message received:', data);
            if (data.type === 'ping') {
              ws.send(JSON.stringify({ type: 'pong' }));
            }
          } catch (error) {
            console.error('WebSocket message parsing error:', error);
          }
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          wsRef.current = null;

          if (reconnectAttempts === 0) {
            toast({
              variant: "destructive",
              title: "Connection Error",
              description: "Failed to connect to chat server. Attempting to reconnect...",
            });
          }
        };

        ws.onclose = () => {
          console.log('WebSocket connection closed');

          if (heartbeatInterval) {
            clearInterval(heartbeatInterval);
            heartbeatInterval = null;
          }

          wsRef.current = null;

          if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
            const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
            reconnectAttempts++;
            console.log(`Attempting to reconnect in ${delay}ms (attempt ${reconnectAttempts})`);

            if (reconnectTimeout) {
              clearTimeout(reconnectTimeout);
            }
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
        wsRef.current = null;
        toast({
          variant: "destructive",
          title: "Connection Error",
          description: "Failed to connect to chat server. Please refresh the page.",
        });
      }
    };

    connect();

    return () => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
      if (heartbeatInterval) {
        clearInterval(heartbeatInterval);
      }
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
      }
      wsRef.current = null;
    };
  }, [user, toast]);

  return wsRef.current;
}