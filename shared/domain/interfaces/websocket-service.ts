import type { Message } from "../entities/message";

export interface WebSocketMessage {
  type: string;
  data?: any;
  characterId?: number;
}

export interface WebSocketService {
  connect(): Promise<void>;
  disconnect(): void;
  sendMessage(message: WebSocketMessage): void;
  onMessage(handler: (message: WebSocketMessage) => void): void;
  onConnectionChange(handler: (connected: boolean) => void): void;
}

export interface WebSocketConfig {
  heartbeatInterval: number;
  maxReconnectAttempts: number;
  baseReconnectDelay: number;
}
