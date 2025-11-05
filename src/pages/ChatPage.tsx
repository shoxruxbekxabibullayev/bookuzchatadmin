import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useLayoutEffect,
} from "react";
import {
  MainContainer,
  Sidebar,
  Search,
  ConversationList,
  Conversation,
  Avatar,
  MessageList,
  MessageInput,
  TypingIndicator,
  VoiceCallButton,
  VideoCallButton,
  EllipsisButton,
  ConversationHeader,
  type MessageModel,
} from "@chatscope/chat-ui-kit-react";
import "@chatscope/chat-ui-kit-styles/dist/default/styles.min.css";
import { useChat } from "../hooks/useChat";
import { format } from "date-fns";
import type { ChatRoom as ChatRoomType } from "../types";
import { useParams, useNavigate } from "react-router";
import Message from "../components/Message";

const ChatPage: React.FC = () => {
  const { chatRoomId } = useParams<{ chatRoomId?: string }>();
  const navigate = useNavigate();

  const {
    chatRooms,
    chatRoomsLoading,
    activeChatRoom,
    messages,
    messagesLoading,
    typingUsers,
    onlineUsers,
    user,
    fetchChatRooms,
    searchChatRooms,
    joinChatRoom,
    sendMessage,
    startTyping,
    stopTyping,
    markRoomAsRead,
    markMessageAsRead,
    loadMoreMessages,
    isConnected,
    currentPage,
  } = useChat();

  const [searchQuery, setSearchQuery] = useState("");
  const [messageInput, setMessageInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const messageListRef = useRef<HTMLDivElement>(null);

  // Load chat rooms on mount
  useEffect(() => {
    console.log("📋 Loading chat rooms...");
    fetchChatRooms();
  }, [fetchChatRooms]);

  // Handle URL parameter for chat room ID - PRIORITY 1
  useEffect(() => {
    if (chatRoomId && chatRooms.length > 0) {
      const chatRoom = chatRooms.find((room) => room._id === chatRoomId);
      console.log(
        "URL chatRoomId:",
        chatRoomId,
        "Found chat room:",
        chatRoom?._id,
        "Current active:",
        activeChatRoom?._id
      );

      if (chatRoom && (!activeChatRoom || activeChatRoom._id !== chatRoomId)) {
        console.log("🔄 Joining chat room from URL:", chatRoomId);
        joinChatRoom(chatRoomId);
      }
    }
  }, [chatRoomId, chatRooms, activeChatRoom, joinChatRoom]);

  // Handle auto-join after chat rooms load (for page refresh) - PRIORITY 2
  useEffect(() => {
    if (
      chatRoomId &&
      chatRooms.length > 0 &&
      !chatRoomsLoading &&
      !activeChatRoom
    ) {
      const chatRoom = chatRooms.find((room) => room._id === chatRoomId);
      if (chatRoom) {
        console.log("🔄 Auto-joining chat room after refresh:", chatRoomId);
        joinChatRoom(chatRoomId);
      }
    }
  }, [chatRooms, chatRoomsLoading, chatRoomId, activeChatRoom, joinChatRoom]);

  // Handle search
  const handleSearch = useCallback(
    (query: string) => {
      setSearchQuery(query);
      if (query.trim()) {
        searchChatRooms(query);
      } else {
        fetchChatRooms();
      }
    },
    [searchChatRooms, fetchChatRooms]
  );

  // Handle conversation selection
  const handleConversationSelect = useCallback(
    (chatRoomId: string) => {
      navigate(`/chat/${chatRoomId}`);
    },
    [navigate]
  );

  // Handle message sending
  const handleSendMessage = useCallback(async () => {
    console.log("handleSendMessage called with:", {
      messageInput,
      activeChatRoom,
    });

    if (!messageInput.trim() || !activeChatRoom) {
      console.log("Cannot send message - missing input or activeChatRoom");
      return;
    }

    try {
      console.log("Attempting to send message via socket...");
      await sendMessage(messageInput);
      console.log("Message sent successfully!");
      setMessageInput("");
      setIsTyping(false);
      stopTyping();
    } catch (error) {
      console.error("Failed to send message:", error);
      alert("Failed to send message. Please try again.");
    }
  }, [messageInput, activeChatRoom, sendMessage, stopTyping]);

  // Handle typing
  const handleTyping = useCallback(
    async (value: string) => {
      setMessageInput(value);

      if (!isTyping && value.trim()) {
        setIsTyping(true);
        await startTyping();
      } else if (isTyping && !value.trim()) {
        setIsTyping(false);
        await stopTyping();
      }
    },
    [isTyping, startTyping, stopTyping]
  );

  // Mark room as read when messages are loaded
  useEffect(() => {
    if (activeChatRoom && messages.length > 0) {
      markRoomAsRead();
    }
  }, [activeChatRoom, messages, markRoomAsRead]);

  // Auto-mark incoming messages as read when they appear
  useEffect(() => {
    if (activeChatRoom && messages.length > 0) {
      const unreadIncomingMessages = messages.filter(
        (msg) => msg.authorId !== user?._id && !msg.isRead
      );

      unreadIncomingMessages.forEach((msg) => {
        console.log("📖 Auto-marking message as read:", msg._id);
        markMessageAsRead(msg._id);
      });
    }
  }, [messages, activeChatRoom, user?._id, markMessageAsRead]);

  // Improved load more messages function with scroll position preservation
  const handleLoadMore = useCallback(async () => {
    console.log("🎯 handleLoadMore called", {
      isLoadingMore,
      activeChatRoom: activeChatRoom?._id,
      messagesLength: messages.length,
    });

    if (isLoadingMore || !activeChatRoom) {
      console.log(
        "❌ Cannot load more - loading:",
        isLoadingMore,
        "activeChatRoom:",
        !!activeChatRoom
      );
      return;
    }

    try {
      setIsLoadingMore(true);
      console.log("🔄 Starting to load more messages...");

      // Store current scroll position and height
      const container = messageListRef.current;
      const scrollTop = container?.scrollTop || 0;
      const scrollHeight = container?.scrollHeight || 0;

      console.log("📏 Scroll position before load:", {
        scrollTop,
        scrollHeight,
      });
      await loadMoreMessages();
      console.log("✅ loadMoreMessages completed");

      // Preserve scroll position after loading older messages
      setTimeout(() => {
        if (container) {
          const newScrollHeight = container.scrollHeight;
          const heightDifference = newScrollHeight - scrollHeight;
          container.scrollTop = scrollTop + heightDifference;
          console.log("📏 Scroll position after load:", {
            newScrollTop: scrollTop + heightDifference,
            heightDifference,
          });
        }
      }, 50);
    } catch (error) {
      console.error("❌ Failed to load more messages:", error);
    } finally {
      setIsLoadingMore(false);
      console.log("🏁 Finished loading more messages");
    }
  }, [isLoadingMore, activeChatRoom, loadMoreMessages, messages.length]);

  // Handle scroll position and lazy loading
  const handleScroll = useCallback(() => {
    if (!messageListRef.current) return;

    const { scrollTop, scrollHeight, clientHeight } = messageListRef.current;
    const isBottom = Math.abs(scrollHeight - clientHeight - scrollTop) < 10;
    setIsAtBottom(isBottom);

    console.log("🔄 Scroll event:", {
      scrollTop,
      scrollHeight,
      clientHeight,
      isBottom,
      isLoadingMore,
      messagesLength: messages.length,
      threshold: scrollTop < 150,
    });

    // Auto-load more messages when scrolling near the top
    if (
      scrollTop < 150 && // Threshold for loading older messages
      !isLoadingMore &&
      messages.length > 0
    ) {
      console.log(
        "🚀 Auto-loading older messages - scroll position:",
        scrollTop
      );
      handleLoadMore();
    }
  }, [isLoadingMore, handleLoadMore, messages.length]);

  // Add scroll event listener
  useEffect(() => {
    const container = messageListRef.current;
    if (container) {
      console.log("🔧 Setting up scroll listener on container");

      // Test if scroll events work
      const testScroll = () => {
        console.log("🎯 SCROLL EVENT FIRED!");
      };

      container.addEventListener("scroll", testScroll);
      container.addEventListener("scroll", handleScroll);

      // Add click test to verify ref is working
      const testClick = () => {
        console.log("🎯 CLICK EVENT FIRED - Container is working!");
        console.log("Container scroll info:", {
          scrollTop: container.scrollTop,
          scrollHeight: container.scrollHeight,
          clientHeight: container.clientHeight,
        });
      };

      container.addEventListener("click", testClick);

      return () => {
        console.log("🧹 Cleaning up scroll listener");
        container.removeEventListener("scroll", testScroll);
        container.removeEventListener("scroll", handleScroll);
        container.removeEventListener("click", testClick);
      };
    } else {
      console.log("❌ No container found for scroll listener");
    }
  }, [handleScroll]);

  // Auto-scroll to bottom on initial load
  useLayoutEffect(() => {
    if (messageListRef.current && messages.length > 0 && !messagesLoading) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [messages, messagesLoading]);

  // Auto-scroll to bottom for new messages if user is already at bottom
  useEffect(() => {
    if (isAtBottom && messages.length > 0) {
      setTimeout(() => {
        if (messageListRef.current) {
          messageListRef.current.scrollTop =
            messageListRef.current.scrollHeight;
        }
      }, 100);
    }
  }, [messages.length, isAtBottom]);

  // Get conversation display name
  const getConversationName = (chatRoom: ChatRoomType) => {
    if (!chatRoom.members || chatRoom.members.length === 0) return "Unknown";

    // Find the other member (not the current user)
    const otherMember = chatRoom.members.find(
      (member) => member._id !== user?._id
    );
    return otherMember?.fullName || "Unknown";
  };

  // Get conversation avatar
  const getConversationAvatar = (chatRoom: ChatRoomType) => {
    if (!chatRoom.members || chatRoom.members.length === 0) {
      return "https://chatscope.io/storybook/react/assets/zoe-E7ZdmXF0.svg";
    }

    const otherMember = chatRoom.members.find(
      (member) => member._id !== user?._id
    );
    // For now, use a default avatar - you can extend this to use real avatars
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(
      otherMember?.fullName || "User"
    )}&background=667eea&color=fff`;
  };

  // Get conversation status
  const getConversationStatus = (chatRoom: ChatRoomType) => {
    if (!chatRoom.members || chatRoom.members.length === 0)
      return "unavailable";

    const otherMember = chatRoom.members.find(
      (member) => member._id !== user?._id
    );
    const isOnline = onlineUsers.includes(otherMember?._id || "");
    return isOnline ? "available" : "unavailable";
  };

  // Get unread count for conversation
  const getUnreadCount = () => {
    // This would need to be implemented based on your backend data
    // For now, return 0
    return 0;
  };

  // Convert messages to chatscope format
  const formatMessages = (): (MessageModel & { isRead: boolean })[] => {
    return messages.map((msg, index) => {
      const isIncoming = msg.authorId !== user?._id;
      const prevMessage = messages[index - 1];
      const nextMessage = messages[index + 1];

      let position: "single" | "first" | "normal" | "last" = "single";

      if (isIncoming) {
        if (
          prevMessage?.authorId === msg.authorId &&
          nextMessage?.authorId === msg.authorId
        ) {
          position = "normal";
        } else if (prevMessage?.authorId === msg.authorId) {
          position = "last";
        } else if (nextMessage?.authorId === msg.authorId) {
          position = "first";
        }
      } else {
        if (
          prevMessage?.authorId === msg.authorId &&
          nextMessage?.authorId === msg.authorId
        ) {
          position = "normal";
        } else if (prevMessage?.authorId === msg.authorId) {
          position = "last";
        } else if (nextMessage?.authorId === msg.authorId) {
          position = "first";
        }
      }

      // Format date for individual message
      const messageDate = new Date(msg.createdAt);
      const now = new Date();
      const isToday = messageDate.toDateString() === now.toDateString();
      const isYesterday =
        new Date(now.getTime() - 24 * 60 * 60 * 1000).toDateString() ===
        messageDate.toDateString();

      let dateDisplay = format(messageDate, "HH:mm");
      if (!isToday) {
        if (isYesterday) {
          dateDisplay = `Yesterday ${format(messageDate, "HH:mm")}`;
        } else {
          dateDisplay = format(messageDate, "MMM d, HH:mm");
        }
      }

      return {
        direction: isIncoming ? ("incoming" as const) : ("outgoing" as const),
        message: msg.content,
        position,
        sender: msg.author?.fullName || "Unknown",
        sentTime: dateDisplay,
        isRead: msg.isRead,
        messageId: msg._id,
      };
    });
  };

  // Get typing indicator content
  const getTypingIndicator = () => {
    if (typingUsers.length === 0) return null;

    const typingUser = activeChatRoom?.members.find(
      (member) => typingUsers.includes(member._id) && member._id !== user?._id
    );

    if (!typingUser) return null;

    return `${typingUser.fullName} is typing`;
  };

  // Handle back button
  const handleBack = useCallback(() => {
    navigate("/chat");
  }, [navigate]);

  // Debug logging
  console.log("🔍 Debug - URL chatRoomId:", chatRoomId);
  console.log("🔍 Debug - activeChatRoom:", activeChatRoom?._id);
  console.log("🔍 Debug - chatRooms count:", chatRooms.length);
  console.log(
    "🔍 Debug - chatRooms IDs:",
    chatRooms.map((r) => r._id)
  );
  console.log("🔍 Debug - socket connected:", isConnected);
  console.log("🔍 Debug - user:", user?.fullName);
  console.log("🔍 Debug - messages count:", messages.length);
  console.log("🔍 Debug - isLoadingMore:", isLoadingMore);
  console.log("🔍 Debug - messagesLoading:", messagesLoading);
  console.log("🔍 Debug - isAtBottom:", isAtBottom);
  console.log("🔍 Debug - currentPage:", currentPage);

  return (
    <div style={{ height: "100vh", width: "100vw" }}>
      <MainContainer responsive style={{ height: "100%" }}>
        <Sidebar position="left">
          <Search
            placeholder="Search..."
            value={searchQuery}
            onChange={handleSearch}
          />
          <ConversationList>
            {chatRoomsLoading ? (
              <div style={{ padding: "20px", textAlign: "center" }}>
                Loading conversations...
              </div>
            ) : (
              chatRooms.map((chatRoom) => {
                const conversationName = getConversationName(chatRoom);
                const isActive = activeChatRoom?._id === chatRoom._id;

                return (
                  <Conversation
                    key={chatRoom._id}
                    info="Click to start chatting"
                    lastSenderName={conversationName}
                    name={conversationName}
                    unreadCnt={getUnreadCount()}
                    onClick={() => handleConversationSelect(chatRoom._id)}
                    active={isActive}
                  >
                    <Avatar
                      name={conversationName}
                      src={getConversationAvatar(chatRoom)}
                      status={getConversationStatus(chatRoom)}
                    />
                  </Conversation>
                );
              })
            )}
          </ConversationList>
        </Sidebar>
        <div className="cs-chat-container">
          {activeChatRoom ? (
            <>
              <ConversationHeader>
                <ConversationHeader.Back onClick={handleBack} />
                <Avatar
                  name={getConversationName(activeChatRoom)}
                  src={getConversationAvatar(activeChatRoom)}
                />
                <ConversationHeader.Content
                  info={`${
                    getConversationStatus(activeChatRoom) === "available"
                      ? "Online"
                      : "Offline"
                  }`}
                  userName={getConversationName(activeChatRoom)}
                />
                <ConversationHeader.Actions>
                  <VoiceCallButton />
                  <VideoCallButton />
                  <EllipsisButton orientation="vertical" />
                </ConversationHeader.Actions>
              </ConversationHeader>
              <div
                ref={messageListRef}
                className="flex-1 overflow-y-auto bg-gray-50 hide-scrollbar"
                style={{ height: "calc(100vh - 200px)", minHeight: "400px" }}
              >
                <MessageList
                  typingIndicator={
                    getTypingIndicator() ? (
                      <TypingIndicator content={getTypingIndicator()!} />
                    ) : undefined
                  }
                >
                  <div className="p-4">
                    {messages.length > 0 ? (
                      <>
                        {/* Loading more messages indicator */}
                        {isLoadingMore && (
                          <div className="flex justify-center py-4">
                            <div className="flex items-center space-x-2 text-gray-500 text-sm">
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                              <span>Loading older messages...</span>
                            </div>
                          </div>
                        )}

                        {formatMessages().map((msg, index) => {
                          console.log(
                            "📅 Rendering message with date:",
                            msg.sentTime,
                            "for message:",
                            msg.message
                          );
                          return <Message message={msg} key={index} />;
                        })}
                      </>
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          height: "100%",
                          fontSize: "16px",
                          color: "#666",
                          flexDirection: "column",
                          gap: "10px",
                        }}
                      >
                        <div>No messages yet</div>
                        <div style={{ fontSize: "14px", color: "#999" }}>
                          Start the conversation!
                        </div>
                      </div>
                    )}
                    {messagesLoading && (
                      <div style={{ padding: "20px", textAlign: "center" }}>
                        Loading messages...
                      </div>
                    )}
                  </div>
                </MessageList>
              </div>
              <MessageInput
                placeholder={
                  isConnected ? "Type message here" : "Connecting..."
                }
                value={messageInput}
                onChange={handleTyping}
                onSend={handleSendMessage}
                attachButton={false}
                disabled={!isConnected}
              />
              {!isConnected && (
                <div
                  style={{
                    padding: "10px",
                    textAlign: "center",
                    color: "#ff6b6b",
                    fontSize: "12px",
                  }}
                >
                  ⚠️ Not connected to server
                </div>
              )}
              <div
                style={{
                  padding: "5px 10px",
                  textAlign: "center",
                  color: "#666",
                  fontSize: "10px",
                  borderTop: "1px solid #eee",
                }}
              >
                Socket: {isConnected ? "🟢 Connected" : "🔴 Disconnected"} |
                User: {user?.fullName || "Unknown"} | Room:{" "}
                {activeChatRoom?._id || "None"} | At Bottom:{" "}
                {isAtBottom ? "Yes" : "No"} | Page: {currentPage}
              </div>
            </>
          ) : chatRoomId ? (
            <>
              <ConversationHeader>
                <ConversationHeader.Back onClick={handleBack} />
                <ConversationHeader.Content
                  info="Loading conversation..."
                  userName="Loading"
                />
              </ConversationHeader>
              <MessageList>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    height: "100%",
                    fontSize: "16px",
                    color: "#666",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <div>Loading conversation...</div>
                  <div style={{ fontSize: "14px", color: "#999" }}>
                    Please wait while we load the chat room
                  </div>
                </div>
              </MessageList>
              <MessageInput
                placeholder="Loading..."
                value=""
                onChange={() => {}}
                onSend={() => {}}
                attachButton={false}
                disabled={true}
              />
            </>
          ) : chatRooms.length > 0 ? (
            <>
              <ConversationHeader>
                <ConversationHeader.Back onClick={handleBack} />
                <ConversationHeader.Content
                  info="Select a conversation"
                  userName="Chat"
                />
              </ConversationHeader>
              <MessageList>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    height: "100%",
                    fontSize: "16px",
                    color: "#666",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <div>Select a conversation to start chatting</div>
                  <div style={{ fontSize: "14px", color: "#999" }}>
                    Click on any conversation in the sidebar
                  </div>
                </div>
              </MessageList>
              <MessageInput
                placeholder="Select a conversation first"
                value=""
                onChange={() => {}}
                onSend={() => {}}
                attachButton={false}
                disabled={true}
              />
            </>
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: "100%",
                fontSize: "18px",
                color: "#666",
              }}
            >
              {chatRoomsLoading
                ? "Loading conversations..."
                : "No conversations available"}{" "}
              <h1>chat page</h1>
            </div>
          )}
        </div>
      </MainContainer>
    </div>
  );
};

export default ChatPage;

// Add CSS for hiding scrollbar
if (typeof window !== "undefined") {
  const style = document.createElement("style");
  style.innerHTML = `
    .hide-scrollbar {
      scrollbar-width: none; /* Firefox */
      -ms-overflow-style: none;  /* IE 10+ */
    }
    .hide-scrollbar::-webkit-scrollbar { /* Chrome/Safari/Webkit */
      display: none;
    }
  `;
  document.head.appendChild(style);
}
