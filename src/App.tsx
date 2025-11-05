import { ChatProvider } from "./context/ChatContextProvider";
import { useChat } from "./hooks/useChat";
import { AuthLoading } from "./components/AuthLoading";
import ChatPage from "./pages/ChatPage";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";

function AppContent() {
  const { isAuthenticated } = useChat();

  // Show loading while authenticating
  if (!isAuthenticated) {
    return <AuthLoading />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/chat" replace />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/chat/:chatRoomId" element={<ChatPage />} />
      </Routes>
    </BrowserRouter>
  );
}

function App() {
  return (
    <ChatProvider>
      <AppContent />
    </ChatProvider>
  );
}

export default App;
