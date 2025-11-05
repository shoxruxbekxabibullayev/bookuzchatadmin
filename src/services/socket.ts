import { io, Socket } from 'socket.io-client';
import type { SocketResponse } from '../types';

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  connect(token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.socket = io('http://localhost:3026/api/chat', {
          auth: { token },
          transports: ['websocket', 'polling'],
          timeout: 20000,
        });

        this.socket.on('connect', () => {
          console.log('Connected to chat server');
          this.reconnectAttempts = 0;
          resolve();
        });

        this.socket.on('disconnect', (reason) => {
          console.log('Disconnected from chat server:', reason);
          if (reason === 'io server disconnect') {
            // Server disconnected us, try to reconnect
            this.socket?.connect();
          }
        });

        this.socket.on('connect_error', (error) => {
          console.error('Connection error:', error);
          if (this.reconnectAttempts < this.maxReconnectAttempts) {
            setTimeout(() => {
              this.reconnectAttempts++;
              this.socket?.connect();
            }, this.reconnectDelay * this.reconnectAttempts);
          } else {
            reject(error);
          }
        });

        this.socket.on('error', (error) => {
          console.error('Socket error:', error);
          reject(error);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  // Room management
  joinRoom(chatRoomId: string): Promise<SocketResponse> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Socket not connected'));
        return;
      }

      this.socket.emit('client:joinRoom', { chatRoomId }, (response: SocketResponse) => {
        if (response.success) {
          resolve(response);
        } else {
          reject(new Error(response.error || 'Failed to join room'));
        }
      });
    });
  }

  leaveRoom(chatRoomId: string): Promise<SocketResponse> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Socket not connected'));
        return;
      }

      this.socket.emit('client:leaveRoom', { chatRoomId }, (response: SocketResponse) => {
        if (response.success) {
          resolve(response);
        } else {
          reject(new Error(response.error || 'Failed to leave room'));
        }
      });
    });
  }

  // Message handling
  sendMessage(content: string, chatRoomId: string): Promise<SocketResponse> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Socket not connected'));
        return;
      }

      this.socket.emit('client:sendMessage', { content, chatRoomId }, (response: SocketResponse) => {
        if (response.success) {
          resolve(response);
        } else {
          reject(new Error(response.error || 'Failed to send message'));
        }
      });
    });
  }

  markMessageRead(messageId: string): Promise<SocketResponse> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Socket not connected'));
        return;
      }

      this.socket.emit('client:markMessageRead', { messageId }, (response: SocketResponse) => {
        if (response.success) {
          resolve(response);
        } else {
          reject(new Error(response.error || 'Failed to mark message as read'));
        }
      });
    });
  }

  markRoomRead(chatRoomId: string): Promise<SocketResponse> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Socket not connected'));
        return;
      }

      this.socket.emit('client:markRoomRead', { chatRoomId }, (response: SocketResponse) => {
        if (response.success) {
          resolve(response);
        } else {
          reject(new Error(response.error || 'Failed to mark room as read'));
        }
      });
    });
  }

  // Typing indicators
  startTyping(): Promise<SocketResponse> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Socket not connected'));
        return;
      }

      this.socket.emit('client:typingStart', {}, (response: SocketResponse) => {
        if (response.success) {
          resolve(response);
        } else {
          reject(new Error(response.error || 'Failed to start typing'));
        }
      });
    });
  }

  stopTyping(): Promise<SocketResponse> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Socket not connected'));
        return;
      }

      this.socket.emit('client:typingStop', {}, (response: SocketResponse) => {
        if (response.success) {
          resolve(response);
        } else {
          reject(new Error(response.error || 'Failed to stop typing'));
        }
      });
    });
  }

  // Event listeners
  on(event: string, callback: (data: unknown) => void): void {
    this.socket?.on(event, callback);
  }

  off(event: string, callback: (data: unknown) => void): void {
    this.socket?.off(event, callback);
  }

  // Connection events
  onConnect(callback: () => void): void {
    this.socket?.on('connect', callback);
  }

  onDisconnect(callback: (reason: string) => void): void {
    this.socket?.on('disconnect', callback);
  }

  onConnectError(callback: (error: Error) => void): void {
    this.socket?.on('connect_error', callback);
  }
}

export const socketService = new SocketService(); 