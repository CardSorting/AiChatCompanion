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

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host;
      if (!host) {
        console.error('Failed to get host from window.location');
        return;
      }

      const wsUrl = `${protocol}//${host}/ws`;
      console.log('Connecting to WebSocket:', wsUrl);

      try {
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          console.log('WebSocket connected');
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
            console.error('WebSocket message error:', error);
          }
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          toast({
            variant: "destructive",
            title: "Connection Error",
            description: "Failed to connect to chat server. Some features may be limited.",
          });
        };

        ws.onclose = () => {
          console.log('WebSocket disconnected');
          if (heartbeatInterval) {
            clearInterval(heartbeatInterval);
            heartbeatInterval = null;
          }
          // Attempt to reconnect after a delay
          setTimeout(connect, 5000);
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
    };
  }, [user, toast]);
}