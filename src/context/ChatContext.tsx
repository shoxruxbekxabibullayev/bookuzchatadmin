import {
  createContext,
  useReducer,
  useEffect,
  useCallback,
  useRef,
} from "react";
import type {
  ChatContextType,
  Member,
  ChatRoom,
  Message,
  ChatListFilters,
} from "../types";
import { apiService } from "../services/api";
import { socketService } from "../services/socket";

// Action types
type ChatAction =
  | { type: "SET_AUTH"; payload: { user: Member; token: string } }
  | { type: "CLEAR_AUTH" }
  | { type: "SET_CHAT_ROOMS_LOADING"; payload: boolean }
  | { type: "SET_CHAT_ROOMS"; payload: { chatRooms: ChatRoom[]; meta: any } }
  | { type: "SET_CHAT_ROOMS_ERROR"; payload: string | null }
  | { type: "SET_ACTIVE_CHAT_ROOM"; payload: ChatRoom | null }
  | { type: "SET_MESSAGES_LOADING"; payload: boolean }
  | {
      type: "SET_MESSAGES";
      payload: { messages: Message[]; meta: any; unreadCount: number };
    }
  | { type: "ADD_MESSAGE"; payload: Message }
  | { type: "SET_MESSAGES_ERROR"; payload: string | null }
  | { type: "SET_TYPING_USERS"; payload: string[] }
  | { type: "SET_ONLINE_USERS"; payload: string[] }
  | { type: "SET_SOCKET_CONNECTED"; payload: boolean }
  | { type: "SET_SOCKET_ERROR"; payload: string | null }
  | { type: "APPEND_MESSAGES"; payload: Message[] }
  | { type: "SET_CURRENT_PAGE"; payload: number }
  | { type: "RESET_PAGINATION" };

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
  chatRoomsMeta: null,

  // Active chat
  activeChatRoom: null as ChatRoom | null,
  messages: [] as Message[],
  messagesLoading: false,
  messagesError: null as string | null,
  messagesMeta: null,
  unreadCount: 0,
  typingUsers: [] as string[],
  onlineUsers: [] as string[],

  // Pagination
  currentPage: 1,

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
    case "SET_CURRENT_PAGE":
      return { ...state, currentPage: action.payload };
    case "RESET_PAGINATION":
      return { ...state, currentPage: 1 };
    default:
      return state;
  }
}

// Create context
export const ChatContext = createContext<ChatContextType | undefined>(
  undefined
);

// Provider component
export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(chatReducer, initialState);
  const currentPageRef = useRef(state.currentPage);

  // Keep ref in sync with state
  useEffect(() => {
    currentPageRef.current = state.currentPage;
  }, [state.currentPage]);

  // Auto-login on mount
  useEffect(() => {
    const token = localStorage.getItem("chat_token");
    if (token) {
      login();
    }
  }, []);

  // Login function
  const login = useCallback(async () => {
    try {
      const response = await apiService.adminAuth();
      const { token, member } = response.data;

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
    socketService.on("server:newMessage", (data: any) => {
      if (data.success && data.payload) {
        dispatch({ type: "ADD_MESSAGE", payload: data.payload });
      }
    });

    socketService.on("server:userTyping", (data: any) => {
      if (data.success && data.payload) {
        const { isTyping, userId } = data.payload;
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

    socketService.on("server:onlineUsers", (data: any) => {
      if (data.success && data.payload) {
        dispatch({
          type: "SET_ONLINE_USERS",
          payload: data.payload.users.map((u: any) => u.userId),
        });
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
        // Leave current room if any
        if (state.activeChatRoom) {
          await socketService.leaveRoom(state.activeChatRoom._id);
        }

        // Get chat room details
        const response = await apiService.getChatRoom(chatRoomId);
        dispatch({ type: "SET_ACTIVE_CHAT_ROOM", payload: response.data });

        // Join room via socket
        await socketService.joinRoom(chatRoomId);

        // Reset pagination and load first page
        dispatch({ type: "RESET_PAGINATION" });
        await loadMoreMessages();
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
    dispatch({ type: "RESET_PAGINATION" });
  }, [state.activeChatRoom]);

  // Load more messages - Fixed to use ref for current page
  const loadMoreMessages = async () => {
    alert("loadMoreMessages");
    const currentPage = currentPageRef.current;
    console.log("🎯 loadMoreMessages called with page:", currentPage);
    if (!state.activeChatRoom) {
      console.log("❌ No active chat room");
      return;
    }

    try {
      dispatch({ type: "SET_MESSAGES_LOADING", payload: true });
      console.log("📡 Making API call for page:", currentPage);

      // Use the ref value to avoid stale closure
      const response = await apiService.getMessages(state.activeChatRoom._id, {
        page: currentPage,
      });

      console.log("📦 API Response:", {
        messagesCount: response.data?.messages?.length || 0,
        meta: response.meta,
        currentPage: currentPage,
      });

      if (currentPage === 1) {
        // First page - replace messages
        console.log("🔄 First page - replacing messages");
        dispatch({
          type: "SET_MESSAGES",
          payload: {
            messages: response.data.messages,
            meta: response.meta,
            unreadCount: response.data.unreadCount,
          },
        });
      } else {
        // Subsequent pages - append messages to the beginning
        console.log("➕ Appending messages to beginning");
        dispatch({ type: "APPEND_MESSAGES", payload: response.data.messages });
      }

      // Increment page for next load
      const nextPage = currentPage + 1;
      console.log("📈 Incrementing page from", currentPage, "to", nextPage);
      dispatch({ type: "SET_CURRENT_PAGE", payload: nextPage });
    } catch (error) {
      console.error("❌ Error in loadMoreMessages:", error);
      dispatch({
        type: "SET_MESSAGES_ERROR",
        payload:
          error instanceof Error ? error.message : "Failed to load messages",
      });
    } finally {
      dispatch({ type: "SET_MESSAGES_LOADING", payload: false });
    }
  };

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

  // Mark message as read
  const markMessageAsRead = useCallback(async (messageId: string) => {
    try {
      await socketService.markMessageRead(messageId);
    } catch (error) {
      console.error("Failed to mark message as read:", error);
    }
  }, []);

  // Mark room as read
  const markRoomAsRead = useCallback(async () => {
    if (!state.activeChatRoom) return;

    try {
      await socketService.markRoomRead(state.activeChatRoom._id);
    } catch (error) {
      console.error("Failed to mark room as read:", error);
    }
  }, [state.activeChatRoom]);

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

  const contextValue: ChatContextType = {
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

    // Debug info
    currentPage: state.currentPage,
  };

  return (
    <ChatContext.Provider value={contextValue}>{children}</ChatContext.Provider>
  );
}
