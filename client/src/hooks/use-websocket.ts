import { useEffect, useRef } from 'react';
import { useAuth } from './use-auth';
import { useToast } from './use-toast';

export function useWebSocket() {
  const { user } = useAuth();
  const { toast } = useToast();
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!user) return;

    let reconnectTimeout: NodeJS.Timeout | null = null;
    let heartbeatInterval: NodeJS.Timeout | null = null;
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

      console.log('Attempting WebSocket connection to:', wsUrl);

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          console.log('WebSocket connected successfully');
          reconnectAttempts = 0;

          heartbeatInterval = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'pong' }));
            }
          }, 30000);
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'ping') {
              ws.send(JSON.stringify({ type: 'pong' }));
            }
          } catch (error) {
            console.error('WebSocket message parsing error:', error);
          }
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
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
          wsRef.current = null;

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
        toast({
          variant: "destructive",
          title: "Connection Error",
          description: "Failed to connect to chat server. Some features may be limited.",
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