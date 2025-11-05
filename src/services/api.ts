import axios from "axios";
import type { AxiosInstance } from "axios";
import type {
  ApiResponse,
  AuthResponse,
  Member,
  ChatRoom,
  Message,
  ChatListFilters,
  MessageFilters,
} from "../types";

class ApiService {
  private api: AxiosInstance;
  private baseURL = "http://localhost:3026/api";

  constructor() {
    this.api = axios.create({
      baseURL: this.baseURL,
      withCredentials: true, // Important for cookies
    });

    // Request interceptor to add auth token
    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem("chat_token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Response interceptor for error handling
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem("chat_token");
          window.location.reload();
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async adminAuth(): Promise<ApiResponse<AuthResponse>> {
    const response = await this.api.post<ApiResponse<AuthResponse>>(
      "/auth/admin"
    );
    return response.data;
  }

  async getCurrentUser(): Promise<ApiResponse<Member>> {
    const response = await this.api.get<ApiResponse<Member>>("/auth/me");
    return response.data;
  }

  // Chat room endpoints
  async getChatRooms(
    filters: ChatListFilters = {}
  ): Promise<ApiResponse<ChatRoom[]>> {
    const params = new URLSearchParams();

    if (filters.participantName) {
      params.append("participantName", filters.participantName);
    }
    if (filters.startDate) {
      params.append("startDate", filters.startDate);
    }
    if (filters.endDate) {
      params.append("endDate", filters.endDate);
    }
    if (filters.page) {
      params.append("page", filters.page.toString());
    }
    if (filters.limit) {
      params.append("limit", filters.limit.toString());
    }

    const response = await this.api.get<ApiResponse<ChatRoom[]>>(
      `/chat-room?${params.toString()}`
    );
    return response.data;
  }

  async getChatRoom(id: string): Promise<ApiResponse<ChatRoom>> {
    const response = await this.api.get<ApiResponse<ChatRoom>>(
      `/chat-room/${id}`
    );
    return response.data;
  }

  // Message endpoints
  async getMessages(
    chatRoomId: string,
    filters: MessageFilters = {}
  ): Promise<ApiResponse<{ messages: Message[]; unreadCount: number }>> {
    const params = new URLSearchParams();

    if (filters.search) {
      params.append("search", filters.search);
    }
    if (filters.page) {
      params.append("page", filters.page.toString());
    }
    // if (filters.limit) {
    // params.append("limit", filters.limit.toString());
    params.append("limit", "5000");
    // }
    if (filters.sortBy) {
      params.append("sortBy", filters.sortBy);
    }
    if (filters.sortOrder) {
      params.append("sortOrder", filters.sortOrder);
    }

    const response = await this.api.get<
      ApiResponse<{ messages: Message[]; unreadCount: number }>
    >(`/message/chat-room/${chatRoomId}?${params.toString()}`);
    if (response.data.data.messages) {
      response.data.data.messages = response.data.data.messages.reverse();
    }
    return response.data;
  }

  async getMessage(id: string): Promise<ApiResponse<Message>> {
    const response = await this.api.get<ApiResponse<Message>>(`/message/${id}`);
    return response.data;
  }
}

export const apiService = new ApiService();
