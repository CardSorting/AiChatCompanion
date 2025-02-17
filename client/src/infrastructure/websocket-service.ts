import { WebSocketService, WebSocketMessage, WebSocketConfig } from "@shared/domain/interfaces/websocket-service";

export class WebSocketServiceImpl implements WebSocketService {
  private ws: WebSocket | null = null;
  private messageHandlers: ((message: WebSocketMessage) => void)[] = [];
  private connectionHandlers: ((connected: boolean) => void)[] = [];
  private reconnectAttempts = 0;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private _isConnected = false;

  constructor(
    private readonly config: WebSocketConfig = {
      heartbeatInterval: 30000,
      maxReconnectAttempts: 5,
      baseReconnectDelay: 1000
    }
  ) {}

  private getWebSocketUrl(): string {
    const location = window.location;
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = location.host || location.hostname;

    // Handle Replit environment
    if (host.includes('.replit.dev')) {
      return `${protocol}//${host}/ws`;
    }

    // Local development
    const port = location.port || '5000';
    return `${protocol}//${location.hostname}:${port}/ws`;
  }

  get isConnected(): boolean {
    return this._isConnected;
  }

  async connect(): Promise<void> {
    try {
      const wsUrl = this.getWebSocketUrl();
      console.log('Attempting WebSocket connection to:', wsUrl);

      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = this.handleOpen.bind(this);
      this.ws.onmessage = this.handleMessage.bind(this);
      this.ws.onerror = this.handleError.bind(this);
      this.ws.onclose = this.handleClose.bind(this);
    } catch (error) {
      console.error('WebSocket connection error:', error);
      this._isConnected = false;
      this.notifyConnectionChange(false);
      this.scheduleReconnect();
    }
  }

  private handleOpen(): void {
    console.log('WebSocket connected successfully');
    this.reconnectAttempts = 0;
    this._isConnected = true;
    this.notifyConnectionChange(true);
    this.setupHeartbeat();
  }

  private handleMessage(event: MessageEvent): void {
    try {
      const message = JSON.parse(event.data) as WebSocketMessage;
      if (message.type === 'ping') {
        this.sendMessage({ type: 'pong' });
      } else {
        this.messageHandlers.forEach(handler => handler(message));
      }
    } catch (error) {
      console.error('WebSocket message parsing error:', error);
    }
  }

  private handleError(error: Event): void {
    console.error('WebSocket error:', error);
    this._isConnected = false;
    this.notifyConnectionChange(false);
  }

  private handleClose(): void {
    console.log('WebSocket connection closed');
    this.cleanup();
    this._isConnected = false;
    this.notifyConnectionChange(false);
    this.scheduleReconnect();
  }

  private cleanup(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    this.ws = null;
  }

  private setupHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.sendMessage({ type: 'pong' });
      }
    }, this.config.heartbeatInterval);
  }

  private scheduleReconnect(): void {
    if (this.reconnectAttempts < this.config.maxReconnectAttempts) {
      const delay = Math.min(
        this.config.baseReconnectDelay * Math.pow(2, this.reconnectAttempts),
        30000
      );
      this.reconnectAttempts++;
      console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);

      this.reconnectTimeout = setTimeout(() => {
        this.connect();
      }, delay);
    }
  }

  private notifyConnectionChange(connected: boolean): void {
    this.connectionHandlers.forEach(handler => handler(connected));
  }

  disconnect(): void {
    this.cleanup();
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.close();
    }
  }

  sendMessage(message: WebSocketMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  onMessage(handler: (message: WebSocketMessage) => void): void {
    this.messageHandlers.push(handler);
  }

  onConnectionChange(handler: (connected: boolean) => void): void {
    this.connectionHandlers.push(handler);
  }
}