# Chat Admin Panel

A modern, real-time chat administration panel built with React, TypeScript, and Tailwind CSS.

## Features

- **Real-time Messaging**: Live chat with WebSocket integration
- **Chat Room Management**: View and manage all chat rooms
- **Search & Pagination**: Search chat rooms and paginate results
- **Modern UI**: Light blue theme with responsive design
- **Auto Authentication**: Seamless login using external admin cookies
- **Typing Indicators**: Real-time typing status
- **Message History**: Lazy loading of message history
- **Unread Counts**: Track unread messages per room

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS
- **State Management**: React Context + useReducer
- **Routing**: React Router v7
- **Real-time**: Socket.io Client
- **HTTP Client**: Axios
- **Date Handling**: date-fns
- **Forms**: React Hook Form

## Getting Started

### Prerequisites

- Node.js (v16+)
- The chat API backend running on `http://localhost:3000`

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser to `http://localhost:5173`

## Authentication

The admin panel automatically authenticates using the external admin JWT token from cookies. No manual login is required - the system will:

1. Extract the admin token from cookies
2. Call `/auth/admin` endpoint
3. Store the internal token in localStorage
4. Connect to WebSocket for real-time features

## Usage

### Chat List (`/chats`)

- View all chat rooms with pagination
- Search by participant name
- See room activity and participant count
- Click any room to enter the chat

### Chat Room (`/chats/:id`)

- Real-time messaging with typing indicators
- Message history with lazy loading
- Online user status
- Unread message tracking
- Responsive design for mobile and desktop

## API Integration

The admin panel integrates with the following backend endpoints:

- `POST /auth/admin` - Admin authentication
- `GET /chat-room` - List chat rooms with filters
- `GET /chat-room/:id` - Get specific chat room
- `GET /message/chat-room/:id` - Get messages with pagination
- WebSocket namespace `/api/chat` - Real-time messaging

## Development

### Project Structure

```
src/
├── components/     # Reusable UI components
├── context/       # React context and state management
├── hooks/         # Custom React hooks
├── pages/         # Page components
├── router/        # Routing configuration
├── services/      # API and WebSocket services
├── types/         # TypeScript type definitions
└── App.tsx        # Main application component
```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Styling

The application uses Tailwind CSS with a custom light blue theme:

- Primary blue: `#3b82f6`
- Light blue background: `#f8fafc`
- Consistent spacing and typography
- Responsive design patterns
- Custom scrollbars and animations

## Real-time Features

- **WebSocket Connection**: Automatic connection with JWT authentication
- **Message Broadcasting**: Real-time message delivery
- **Typing Indicators**: Show when users are typing
- **Online Status**: Track user presence
- **Auto-reconnection**: Handle connection drops gracefully

## Performance

- **Lazy Loading**: Messages load in chunks (20 per page)
- **Debounced Search**: Search queries are debounced to reduce API calls
- **Optimized Re-renders**: Efficient state management with useReducer
- **Custom Scroll**: Smooth scrolling with performance optimizations

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Contributing

1. Follow the existing code style
2. Add TypeScript types for new features
3. Test real-time functionality
4. Ensure responsive design works on mobile

## License

This project is part of the BACH chat application suite.
