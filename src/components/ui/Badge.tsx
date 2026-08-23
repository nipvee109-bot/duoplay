import React from 'react';

export type BadgeVariant =
  | 'popular'
  | 'new'
  | 'fast'
  | 'multiplayer'
  | 'favorite'
  | 'winner'
  | 'ready'
  | 'reconnecting'
  | 'couple'
  | 'friends'
  | 'group'
  | 'default'
  | 'success'
  | 'danger'
  | 'warning'
  | 'indigo';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  icon?: React.ReactNode;
}

export function Badge({ children, variant = 'default', className = '', icon }: BadgeProps) {
  const variants: Record<BadgeVariant, string> = {
    popular: 'bg-rose-50 text-rose-700 border-rose-200/80',
    new: 'bg-amber-50 text-amber-700 border-amber-200/80',
    fast: 'bg-yellow-50 text-yellow-800 border-yellow-200/80',
    multiplayer: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    favorite: 'bg-pink-50 text-pink-700 border-pink-200/80',
    winner: 'bg-amber-100 text-amber-900 border-amber-300 font-black',
    ready: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    reconnecting: 'bg-amber-50 text-amber-700 border-amber-200/80 animate-pulse',
    couple: 'bg-pink-50 text-pink-700 border-pink-200/80',
    friends: 'bg-amber-50 text-amber-700 border-amber-200/80',
    group: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    default: 'bg-slate-100 text-slate-700 border-slate-200/80',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    danger: 'bg-rose-50 text-rose-700 border-rose-200/80',
    warning: 'bg-amber-50 text-amber-700 border-amber-200/80',
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200/80'
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border shadow-2xs transition-colors select-none ${variants[variant] || variants.default} ${className}`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
