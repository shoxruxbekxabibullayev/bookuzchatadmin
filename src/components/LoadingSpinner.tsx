import React from 'react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
  className?: string;
}

export function LoadingSpinner({ size = 'md', text, className = '' }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'h-6 w-6',
    md: 'h-10 w-10',
    lg: 'h-16 w-16',
  };

  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div className="relative">
        <div className={`spinner rounded-full border-4 border-transparent border-t-white ${sizeClasses[size]}`}></div>
        <div className={`absolute inset-0 rounded-full border-4 border-transparent border-r-purple-400 animate-pulse ${sizeClasses[size]}`}></div>
      </div>
      {text && <p className="mt-3 text-sm text-gray-600 font-medium">{text}</p>}
    </div>
  );
} 