import React from 'react';

export function AuthLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="glass-card p-8 text-center max-w-md w-full fade-in">
        <div className="relative mb-6">
          <div className="spinner rounded-full h-16 w-16 border-4 border-transparent border-t-white mx-auto"></div>
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-r-purple-400 animate-pulse"></div>
        </div>
        <h2 className="gradient-text text-2xl font-bold mb-2">Authenticating</h2>
        <p className="text-gray-600 mb-4">Connecting to admin panel</p>
        <div className="flex justify-center space-x-1">
          <div className="typing-dot w-2 h-2 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full"></div>
          <div className="typing-dot w-2 h-2 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full"></div>
          <div className="typing-dot w-2 h-2 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full"></div>
        </div>
      </div>
    </div>
  );
} 