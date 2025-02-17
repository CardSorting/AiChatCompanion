import { useEffect, useRef, useCallback } from 'react';
import { useAuth } from './use-auth';
import { useToast } from './use-toast';
import { WebSocketServiceImpl } from '../infrastructure/websocket-service';
import type { WebSocketMessage } from '@shared/domain/interfaces/websocket-service';

export function useWebSocket() {
  const { user } = useAuth();
  const { toast } = useToast();
  const wsServiceRef = useRef<WebSocketServiceImpl | null>(null);

  const handleConnectionChange = useCallback((connected: boolean) => {
    if (!connected) {
      toast({
        variant: "destructive",
        title: "Connection Lost",
        description: "Lost connection to chat server. Attempting to reconnect...",
      });
    } else {
      console.log('WebSocket connected successfully');
    }
  }, [toast]);

  useEffect(() => {
    // Only establish connection when user is authenticated
    if (!user) {
      console.log('No authenticated user, skipping WebSocket connection');
      return;
    }

    console.log('Initializing WebSocket connection for user:', user.id);
    const wsService = new WebSocketServiceImpl();
    wsServiceRef.current = wsService;

    wsService.onConnectionChange(handleConnectionChange);
    wsService.connect().catch(error => {
      console.error('Failed to establish WebSocket connection:', error);
      toast({
        variant: "destructive",
        title: "Connection Error",
        description: "Failed to connect to chat server. Please try again later.",
      });
    });

    return () => {
      console.log('Cleaning up WebSocket connection');
      wsService.disconnect();
      wsServiceRef.current = null;
    };
  }, [user, handleConnectionChange, toast]);

  const sendMessage = useCallback((message: WebSocketMessage) => {
    if (!wsServiceRef.current?.isConnected) {
      console.warn('Attempted to send message while disconnected');
      return;
    }
    wsServiceRef.current.sendMessage(message);
  }, []);

  return {
    sendMessage,
    isConnected: !!wsServiceRef.current?.isConnected,
    service: wsServiceRef.current
  };
}