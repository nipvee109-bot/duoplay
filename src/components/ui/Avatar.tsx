import React from 'react';

interface AvatarProps {
  name: string;
  avatar?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const colors = [
  'bg-rose-500', 'bg-pink-500', 'bg-fuchsia-500', 'bg-purple-500',
  'bg-violet-500', 'bg-indigo-500', 'bg-blue-500', 'bg-sky-500',
  'bg-cyan-500', 'bg-teal-500', 'bg-emerald-500', 'bg-amber-500'
];

export function Avatar({ name, avatar, size = 'md', className = '' }: AvatarProps) {
  const getInitials = (n: string) => (n ? n.substring(0, 2).toUpperCase() : '?');

  const hash = (name || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const colorIndex = hash % colors.length;
  const bgColor = colors[colorIndex];

  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-2xl',
  };

  const emojiSizes = {
    sm: 'text-sm',
    md: 'text-lg',
    lg: 'text-2xl',
    xl: 'text-3xl',
  };

  // If avatar is an emoji
  if (avatar) {
    return (
      <div
        className={`${sizes[size]} bg-indigo-50 border border-indigo-100 ${className} rounded-full flex items-center justify-center shadow-xs shrink-0 select-none`}
      >
        <span className={emojiSizes[size]}>{avatar}</span>
      </div>
    );
  }

  return (
    <div
      className={`${sizes[size]} ${bgColor} ${className} text-white rounded-full flex items-center justify-center font-bold shadow-xs shrink-0 select-none`}
    >
      {getInitials(name)}
    </div>
  );
}
