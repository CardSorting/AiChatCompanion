import type { Message } from "../entities/message";
import type { ChatSession } from "../entities/chat-session";

export interface ChatService {
  startSession(characterId: number, userId: number): Promise<ChatSession>;
  sendMessage(message: Message): Promise<void>;
  getMessages(sessionId: number): Promise<Message[]>;
  endSession(sessionId: number): Promise<void>;
}

export interface ChatEventHandler {
  onMessageReceived(message: Message): void;
  onSessionStarted(session: ChatSession): void;
  onSessionEnded(sessionId: number): void;
  onError(error: Error): void;
}
