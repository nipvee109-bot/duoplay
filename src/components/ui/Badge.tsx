import React, { useState, useEffect, useRef, forwardRef, ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, HTMLAttributes } from 'react';


interface BadgeProps {
  children: React.ReactNode;
  variant?: 'couple' | 'friends' | 'group' | 'default';
  className?: string;
}

export function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
  const variants = {
    couple: 'bg-pink-100 text-pink-700',
    friends: 'bg-amber-100 text-amber-700',
    group: 'bg-indigo-100 text-indigo-700',
    default: 'bg-slate-100 text-slate-700',
  };

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
}
