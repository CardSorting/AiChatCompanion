import { useEffect } from 'react';
import { useAuth } from './use-auth';
import { useToast } from './use-toast';

export function useWebSocket() {
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!user) return;

    let ws: WebSocket | null = null;
    let heartbeatInterval: NodeJS.Timeout | null = null;
    let reconnectTimeout: NodeJS.Timeout | null = null;
    let reconnectAttempts = 0;
    const MAX_RECONNECT_ATTEMPTS = 5;

    const connect = () => {
      // Get the current origin from window.location
      const origin = window.location.origin;
      if (!origin) {
        console.error('Failed to get origin from window.location');
        return;
      }

      // Replace http/https with ws/wss
      const wsProtocol = origin.startsWith('https') ? 'wss:' : 'ws:';
      const wsOrigin = origin.replace(/^http(s)?:/, wsProtocol);
      const wsUrl = `${wsOrigin}/ws`;

      console.log('Attempting WebSocket connection to:', wsUrl);

      try {
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          console.log('WebSocket connected successfully');
          reconnectAttempts = 0; // Reset reconnect attempts on successful connection

          // Start heartbeat after successful connection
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
          if (heartbeatInterval) {
            clearInterval(heartbeatInterval);
            heartbeatInterval = null;
          }

          // Attempt to reconnect after a delay, with increasing backoff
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
  }, [user, toast]);
}