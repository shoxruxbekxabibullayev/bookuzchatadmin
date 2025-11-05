import type {
  MessageModel,
  MessagePayload,
} from "@chatscope/chat-ui-kit-react";
import type {
  MessageDirection,
  MessageType,
} from "@chatscope/chat-ui-kit-react/src/types/unions";

// API Response types
export interface ApiResponse<T = any> {
  data: T;
  message: string;
  status?: number;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    hasNext?: boolean;
    hasPrev?: boolean;
  };
}

// Member types
export interface Member {
  _id: string;
  fullName: string;
  userId?: string;
  role: "ADMIN" | "CUSTOMER" | "AI";
  createdAt: string;
  updatedAt: string;
}

// Chat Room types
export interface ChatRoom {
  _id: string;
  members: Member[];
  createdAt: string;
  updatedAt: string;
}

// Message types
export interface Message {
  _id: string;
  content: string;
  authorId: string;
  chatRoomId: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
  updatedAt: string;
  author?: Member;
}

// Auth types
export interface AuthResponse {
  token: string;
  member: Member;
}

// Chat List filters
export interface ChatListFilters {
  participantName?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

// Message filters
export interface MessageFilters {
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: "createdAt" | "updatedAt";
  sortOrder?: "asc" | "desc";
}

// Socket types
export interface SocketResponse<T = any> {
  type: string;
  payload: T;
  success: boolean;
  error?: string;
}

// Socket events
export interface SocketEvents {
  // Room management
  "client:joinRoom": { chatRoomId: string };
  "client:leaveRoom": { chatRoomId: string };
  "server:joinedRoom": { room: string };
  "server:leftRoom": { room: string };
  "server:userJoined": { userId: string; chatRoomId: string };
  "server:userLeft": { userId: string; chatRoomId: string };

  // Message handling
  "client:sendMessage": { content: string; chatRoomId: string };
  "server:newMessage": {
    id: string;
    content: string;
    authorId: string;
    chatRoomId: string;
    createdAt: string;
    isRead: boolean;
  };
  "client:markMessageRead": { messageId: string };
  "client:markRoomRead": { chatRoomId: string };
  "server:messageRead": { messageId: string; readAt: string; readBy: string };
  "server:roomRead": { chatRoomId: string; readBy: string; readAt: string };

  // Typing indicators
  "client:typingStart": {};
  "client:typingStop": {};
  "server:userTyping": {
    isTyping: boolean;
    userId: string;
    chatRoomId: string;
  };

  // Presence tracking
  "server:onlineUsers": { users: { userId: string }[]; count: number };
}

// Context types
export interface ChatContextType {
  // Auth
  isAuthenticated: boolean;
  user: Member | null;
  token: string | null;
  login: () => Promise<void>;
  logout: () => void;

  // Chat list
  chatRooms: ChatRoom[];
  chatRoomsLoading: boolean;
  chatRoomsError: string | null;
  chatRoomsMeta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  } | null;
  fetchChatRooms: (filters?: ChatListFilters) => Promise<void>;
  searchChatRooms: (query: string) => void;

  // Active chat
  activeChatRoom: ChatRoom | null;
  messages: Message[];
  messagesLoading: boolean;
  messagesError: string | null;
  messagesMeta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  } | null;
  unreadCount: number;
  typingUsers: string[];
  onlineUsers: string[];

  // Actions
  joinChatRoom: (chatRoomId: string) => Promise<void>;
  leaveChatRoom: () => void;
  sendMessage: (content: string) => Promise<void>;
  loadMoreMessages: () => Promise<void>;
  markRoomAsRead: () => Promise<void>;
  markMessageAsRead: (messageId: string) => Promise<void>;
  startTyping: () => void;
  stopTyping: () => void;

  // Socket
  isConnected: boolean;
  socketError: string | null;

  // Debug info
  currentPage: number;
}
