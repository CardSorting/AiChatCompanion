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
    }
  }, [toast]);

  useEffect(() => {
    if (!user) return;

    const wsService = new WebSocketServiceImpl();
    wsServiceRef.current = wsService;

    wsService.onConnectionChange(handleConnectionChange);
    wsService.connect();

    return () => {
      wsService.disconnect();
      wsServiceRef.current = null;
    };
  }, [user, handleConnectionChange]);

  const sendMessage = useCallback((message: WebSocketMessage) => {
    wsServiceRef.current?.sendMessage(message);
  }, []);

  return {
    sendMessage,
    isConnected: !!wsServiceRef.current?.isConnected,
    service: wsServiceRef.current
  };
}