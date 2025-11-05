import { createBrowserRouter } from "react-router";
import { ChatList } from "../pages/ChatList";
import { ChatRoom } from "../pages/ChatRoom";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <ChatList />,
  },
  {
    path: "/chats",
    element: <ChatList />,
  },
  {
    path: "/chats/:id",
    element: <ChatRoom />,
  },
]);
