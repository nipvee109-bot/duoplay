import React, { useState, useEffect, useRef, forwardRef, ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, HTMLAttributes } from 'react';
import { motion } from 'framer-motion';

interface TimerProps {
  duration: number; // in seconds
  onExpire?: () => void;
  isRunning?: boolean;
}

export function Timer({ duration, onExpire, isRunning = true }: TimerProps) {
  const [timeLeft, setTimeLeft] = useState(duration);

  useEffect(() => {
    setTimeLeft(duration);
  }, [duration]);

  useEffect(() => {
    if (!isRunning || timeLeft <= 0) {
      if (timeLeft === 0 && onExpire) {
        onExpire();
      }
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, isRunning, onExpire]);

  const progress = (timeLeft / duration) * 100;
  const isUrgent = timeLeft <= 5;
  const colorClass = isUrgent ? 'text-rose-500' : 'text-indigo-600';
  const bgClass = isUrgent ? 'bg-rose-100' : 'bg-indigo-100';

  return (
    <div className="relative flex items-center justify-center w-16 h-16">
      <svg className="w-full h-full transform -rotate-90">
        <circle
          cx="32"
          cy="32"
          r="28"
          stroke="currentColor"
          strokeWidth="4"
          fill="transparent"
          className="text-slate-100"
        />
        <motion.circle
          cx="32"
          cy="32"
          r="28"
          stroke="currentColor"
          strokeWidth="4"
          fill="transparent"
          strokeDasharray={176}
          strokeDashoffset={176 - (176 * progress) / 100}
          className={`${colorClass} transition-colors duration-300`}
        />
      </svg>
      <div className={`absolute flex items-center justify-center w-10 h-10 rounded-full ${bgClass} ${colorClass} transition-colors duration-300`}>
        <span className="text-lg font-bold">{timeLeft}</span>
      </div>
    </div>
  );
}
