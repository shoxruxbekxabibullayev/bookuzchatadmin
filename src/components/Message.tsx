import type { MessageModel } from "@chatscope/chat-ui-kit-react";

const Message = ({ message }: { message: MessageModel & { isRead: boolean } }) => {
  const isIncoming = message.direction === 'incoming';
  
  return (
    <div className={`flex ${isIncoming ? 'justify-start' : 'justify-end'} mb-3 px-4`}>
      <div className={`flex flex-col ${isIncoming ? 'items-start' : 'items-end'} max-w-xs lg:max-w-md`}>
        {/* Sender name for incoming messages */}
        {isIncoming && (
          <div className="mb-1">
            <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
              {message.sender}
            </span>
          </div>
        )}
        
        {/* Message bubble */}
        <div
          className={`
            relative px-4 py-2 rounded-2xl shadow-sm max-w-full break-words
            ${isIncoming 
              ? 'bg-white border border-gray-200 text-gray-800 rounded-bl-md' 
              : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-br-md'
            }
            transition-all duration-200 hover:shadow-md
          `}
        >
          <p className="text-sm leading-relaxed">{message.message}</p>
          
          {/* Message info (time and read status) */}
          <div className={`flex items-center justify-end mt-1 space-x-1`}>
            {/* Time */}
            <span className={`text-xs font-medium ${
              isIncoming ? 'text-gray-500' : 'text-blue-100'
            }`}>
              {message.sentTime}
            </span>
            
            {/* Read status for outgoing messages */}
            {!isIncoming && (
              <div className="flex items-center">
                {message.isRead ? (
                  <div className="flex items-center text-blue-100">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <svg className="w-3 h-3 -ml-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                ) : (
                  <div className="flex items-center text-blue-100">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        
        {/* Message options button */}
        <button
          className="mt-1 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors duration-200 opacity-0 group-hover:opacity-100"
          type="button"
        >
          <svg
            className="w-4 h-4"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default Message;
