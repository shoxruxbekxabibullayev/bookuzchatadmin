import React, { useReducer, useEffect, useCallback } from "react";
import type { Member, ChatRoom, Message, ChatListFilters } from "../types";
import { apiService } from "../services/api";
import { socketService } from "../services/socket";
import { ChatContext } from "./ChatContext";

// Action types
type ChatAction =
  | { type: "SET_AUTH"; payload: { user: Member; token: string } }
  | { type: "CLEAR_AUTH" }
  | { type: "SET_CHAT_ROOMS_LOADING"; payload: boolean }
  | {
      type: "SET_CHAT_ROOMS";
      payload: { chatRooms: ChatRoom[]; meta: unknown };
    }
  | { type: "SET_CHAT_ROOMS_ERROR"; payload: string | null }
  | { type: "SET_ACTIVE_CHAT_ROOM"; payload: ChatRoom | null }
  | { type: "SET_MESSAGES_LOADING"; payload: boolean }
  | {
      type: "SET_MESSAGES";
      payload: { messages: Message[]; meta: unknown; unreadCount: number };
    }
  | { type: "ADD_MESSAGE"; payload: Message }
  | { type: "SET_MESSAGES_ERROR"; payload: string | null }
  | { type: "SET_TYPING_USERS"; payload: string[] }
  | { type: "SET_ONLINE_USERS"; payload: string[] }
  | { type: "SET_SOCKET_CONNECTED"; payload: boolean }
  | { type: "SET_SOCKET_ERROR"; payload: string | null }
  | { type: "APPEND_MESSAGES"; payload: Message[] }
  | { type: "UPDATE_MESSAGE_READ_STATUS"; payload: string };

// Initial state
const initialState = {
  // Auth
  isAuthenticated: false,
  user: null as Member | null,
  token: localStorage.getItem("chat_token"),

  // Chat list
  chatRooms: [] as ChatRoom[],
  chatRoomsLoading: false,
  chatRoomsError: null as string | null,
  chatRoomsMeta: null as any,

  // Active chat
  activeChatRoom: null as ChatRoom | null,
  messages: [] as Message[],
  messagesLoading: false,
  messagesError: null as string | null,
  messagesMeta: null as any,
  unreadCount: 0,
  typingUsers: [] as string[],
  onlineUsers: [] as string[],

  // Socket
  isConnected: false,
  socketError: null as string | null,
};

// Reducer
function chatReducer(
  state: typeof initialState,
  action: ChatAction
): typeof initialState {
  switch (action.type) {
    case "SET_AUTH":
      return {
        ...state,
        isAuthenticated: true,
        user: action.payload.user,
        token: action.payload.token,
      };
    case "CLEAR_AUTH":
      return {
        ...state,
        isAuthenticated: false,
        user: null,
        token: null,
        activeChatRoom: null,
        messages: [],
        isConnected: false,
      };
    case "SET_CHAT_ROOMS_LOADING":
      return { ...state, chatRoomsLoading: action.payload };
    case "SET_CHAT_ROOMS":
      return {
        ...state,
        chatRooms: action.payload.chatRooms,
        chatRoomsMeta: action.payload.meta,
        chatRoomsError: null,
      };
    case "SET_CHAT_ROOMS_ERROR":
      return { ...state, chatRoomsError: action.payload };
    case "SET_ACTIVE_CHAT_ROOM":
      return { ...state, activeChatRoom: action.payload };
    case "SET_MESSAGES_LOADING":
      return { ...state, messagesLoading: action.payload };
    case "SET_MESSAGES":
      return {
        ...state,
        messages: action.payload.messages,
        messagesMeta: action.payload.meta,
        unreadCount: action.payload.unreadCount,
        messagesError: null,
      };
    case "ADD_MESSAGE":
      return {
        ...state,
        messages: [...state.messages, action.payload],
      };
    case "APPEND_MESSAGES":
      return {
        ...state,
        messages: [...action.payload, ...state.messages],
      };
    case "UPDATE_MESSAGE_READ_STATUS":
      return {
        ...state,
        messages: state.messages.map((msg) =>
          msg._id === action.payload ? { ...msg, isRead: true } : msg
        ),
      };
    case "SET_MESSAGES_ERROR":
      return { ...state, messagesError: action.payload };
    case "SET_TYPING_USERS":
      return { ...state, typingUsers: action.payload };
    case "SET_ONLINE_USERS":
      return { ...state, onlineUsers: action.payload };
    case "SET_SOCKET_CONNECTED":
      return { ...state, isConnected: action.payload };
    case "SET_SOCKET_ERROR":
      return { ...state, socketError: action.payload };
    default:
      return state;
  }
}

// Provider component
export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(chatReducer, initialState);

  // Auto-login on mount
  useEffect(() => {
    login();
  }, []);

  // Login function
  const login = useCallback(async () => {
    try {
      console.log("Attempting admin authentication...");
      const response = await apiService.adminAuth();
      const { token, member } = response.data;

      console.log("Admin authentication successful:", member.fullName);
      localStorage.setItem("chat_token", token);
      dispatch({ type: "SET_AUTH", payload: { user: member, token } });

      // Connect to socket
      await socketService.connect(token);
      dispatch({ type: "SET_SOCKET_CONNECTED", payload: true });

      // Set up socket event listeners
      setupSocketListeners();
    } catch (error) {
      console.error("Login failed:", error);
      localStorage.removeItem("chat_token");
      dispatch({ type: "CLEAR_AUTH" });
    }
  }, []);

  // Logout function
  const logout = useCallback(() => {
    socketService.disconnect();
    localStorage.removeItem("chat_token");
    dispatch({ type: "CLEAR_AUTH" });
  }, []);

  // Setup socket listeners
  const setupSocketListeners = useCallback(() => {
    socketService.on("server:newMessage", (data: unknown) => {
      const response = data as { success: boolean; payload: Message };
      if (response.success && response.payload) {
        dispatch({ type: "ADD_MESSAGE", payload: response.payload });
      }
    });

    socketService.on("server:userTyping", (data: unknown) => {
      const response = data as {
        success: boolean;
        payload: { isTyping: boolean; userId: string };
      };
      if (response.success && response.payload) {
        const { isTyping, userId } = response.payload;
        if (isTyping) {
          dispatch({
            type: "SET_TYPING_USERS",
            payload: [...state.typingUsers, userId],
          });
        } else {
          dispatch({
            type: "SET_TYPING_USERS",
            payload: state.typingUsers.filter((id) => id !== userId),
          });
        }
      }
    });

    socketService.on("server:onlineUsers", (data: unknown) => {
      const response = data as {
        success: boolean;
        payload: { users: { userId: string }[] };
      };
      if (response.success && response.payload) {
        dispatch({
          type: "SET_ONLINE_USERS",
          payload: response.payload.users.map((u) => u.userId),
        });
      }
    });

    socketService.on("server:messageRead", (data: unknown) => {
      const response = data as {
        success: boolean;
        payload: { messageId: string; readAt: string; readBy: string };
      };
      if (response.success && response.payload) {
        console.log("📖 Message marked as read:", response.payload.messageId);
        // Update message read status in state
        dispatch({ type: "UPDATE_MESSAGE_READ_STATUS", payload: response.payload.messageId });
      }
    });

    socketService.onConnect(() => {
      dispatch({ type: "SET_SOCKET_CONNECTED", payload: true });
      dispatch({ type: "SET_SOCKET_ERROR", payload: null });
    });

    socketService.onDisconnect(() => {
      dispatch({ type: "SET_SOCKET_CONNECTED", payload: false });
    });

    socketService.onConnectError((error) => {
      dispatch({ type: "SET_SOCKET_ERROR", payload: error.message });
    });
  }, [state.typingUsers]);

  // Fetch chat rooms
  const fetchChatRooms = useCallback(async (filters: ChatListFilters = {}) => {
    try {
      dispatch({ type: "SET_CHAT_ROOMS_LOADING", payload: true });
      const response = await apiService.getChatRooms(filters);
      dispatch({
        type: "SET_CHAT_ROOMS",
        payload: { chatRooms: response.data, meta: response.meta },
      });
    } catch (error) {
      dispatch({
        type: "SET_CHAT_ROOMS_ERROR",
        payload:
          error instanceof Error ? error.message : "Failed to fetch chat rooms",
      });
    } finally {
      dispatch({ type: "SET_CHAT_ROOMS_LOADING", payload: false });
    }
  }, []);

  // Search chat rooms
  const searchChatRooms = useCallback(
    (query: string) => {
      fetchChatRooms({ participantName: query });
    },
    [fetchChatRooms]
  );

  // Join chat room
  const joinChatRoom = useCallback(
    async (chatRoomId: string) => {
      try {
        console.log("🔄 Joining chat room:", chatRoomId);
        
        // Leave current room if any
        if (state.activeChatRoom) {
          await socketService.leaveRoom(state.activeChatRoom._id);
        }

        // Get chat room details
        const response = await apiService.getChatRoom(chatRoomId);
        dispatch({ type: "SET_ACTIVE_CHAT_ROOM", payload: response.data });

        // Join room via socket
        await socketService.joinRoom(chatRoomId);

        // Load messages directly with the chat room ID
        try {
          dispatch({ type: "SET_MESSAGES_LOADING", payload: true });
          const response = await apiService.getMessages(chatRoomId, { page: 1 });
          
          dispatch({
            type: "SET_MESSAGES",
            payload: {
              messages: response.data.messages,
              meta: response.meta,
              unreadCount: response.data.unreadCount,
            },
          });
          console.log("📨 Loaded messages:", response.data.messages.length);
        } catch (error) {
          console.error("Failed to load messages:", error);
          dispatch({
            type: "SET_MESSAGES_ERROR",
            payload: error instanceof Error ? error.message : "Failed to load messages",
          });
        } finally {
          dispatch({ type: "SET_MESSAGES_LOADING", payload: false });
        }
      } catch (error) {
        console.error("Failed to join chat room:", error);
      }
    },
    [state.activeChatRoom]
  );

  // Leave chat room
  const leaveChatRoom = useCallback(() => {
    if (state.activeChatRoom) {
      socketService.leaveRoom(state.activeChatRoom._id);
    }
    dispatch({ type: "SET_ACTIVE_CHAT_ROOM", payload: null });
    dispatch({
      type: "SET_MESSAGES",
      payload: { messages: [], meta: null, unreadCount: 0 },
    });
  }, [state.activeChatRoom]);

  // Load more messages
  const loadMoreMessages = useCallback(async () => {
    if (!state.activeChatRoom) return;

    try {
      dispatch({ type: "SET_MESSAGES_LOADING", payload: true });
      const currentPage = (state.messagesMeta as { page: number })?.page || 1;
      const response = await apiService.getMessages(state.activeChatRoom._id, {
        page: currentPage,
      });

      if (currentPage === 1) {
        dispatch({
          type: "SET_MESSAGES",
          payload: {
            messages: response.data.messages,
            meta: response.meta,
            unreadCount: response.data.unreadCount,
          },
        });
      } else {
        dispatch({
          type: "APPEND_MESSAGES",
          payload: response.data.messages,
        });
      }
    } catch (error) {
      dispatch({
        type: "SET_MESSAGES_ERROR",
        payload:
          error instanceof Error ? error.message : "Failed to load messages",
      });
    } finally {
      dispatch({ type: "SET_MESSAGES_LOADING", payload: false });
    }
  }, [state.activeChatRoom, state.messagesMeta]);

  // Send message
  const sendMessage = useCallback(
    async (content: string) => {
      if (!state.activeChatRoom) return;

      try {
        await socketService.sendMessage(content, state.activeChatRoom._id);
      } catch (error) {
        console.error("Failed to send message:", error);
      }
    },
    [state.activeChatRoom]
  );

  // Mark room as read
  const markRoomAsRead = useCallback(async () => {
    if (!state.activeChatRoom) return;

    try {
      await socketService.markRoomRead(state.activeChatRoom._id);
    } catch (error) {
      console.error("Failed to mark room as read:", error);
    }
  }, [state.activeChatRoom]);

  // Mark message as read
  const markMessageAsRead = useCallback(async (messageId: string) => {
    try {
      await socketService.markMessageRead(messageId);
    } catch (error) {
      console.error("Failed to mark message as read:", error);
    }
  }, []);

  // Typing indicators
  const startTyping = useCallback(async () => {
    try {
      await socketService.startTyping();
    } catch (error) {
      console.error("Failed to start typing:", error);
    }
  }, []);

  const stopTyping = useCallback(async () => {
    try {
      await socketService.stopTyping();
    } catch (error) {
      console.error("Failed to stop typing:", error);
    }
  }, []);

  const contextValue = {
    // Auth
    isAuthenticated: state.isAuthenticated,
    user: state.user,
    token: state.token,
    login,
    logout,

    // Chat list
    chatRooms: state.chatRooms,
    chatRoomsLoading: state.chatRoomsLoading,
    chatRoomsError: state.chatRoomsError,
    chatRoomsMeta: state.chatRoomsMeta,
    fetchChatRooms,
    searchChatRooms,

    // Active chat
    activeChatRoom: state.activeChatRoom,
    messages: state.messages,
    messagesLoading: state.messagesLoading,
    messagesError: state.messagesError,
    messagesMeta: state.messagesMeta,
    unreadCount: state.unreadCount,
    typingUsers: state.typingUsers,
    onlineUsers: state.onlineUsers,

    // Actions
    joinChatRoom,
    leaveChatRoom,
    sendMessage,
    loadMoreMessages,
    markRoomAsRead,
    markMessageAsRead,
    startTyping,
    stopTyping,

    // Socket
    isConnected: state.isConnected,
    socketError: state.socketError,
  };

  return (
    <ChatContext.Provider value={contextValue}>{children}</ChatContext.Provider>
  );
}
