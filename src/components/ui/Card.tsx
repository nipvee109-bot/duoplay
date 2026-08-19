import React, { useState, useEffect, useRef, forwardRef, ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, HTMLAttributes } from 'react';

import { motion } from 'framer-motion';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  hoverEffect?: boolean;
}

export function Card({ children, className = '', hoverEffect = false, ...props }: CardProps) {
  const Component = hoverEffect ? motion.div : 'div';
  
  const motionProps = hoverEffect ? {
    whileHover: { scale: 1.02, y: -4 },
    transition: { type: 'spring', stiffness: 300, damping: 20 }
  } : {};

  return (
    <Component 
      className={`bg-white rounded-2xl shadow-soft border border-slate-100 p-6 ${className}`}
      {...motionProps as any}
      {...props}
    >
      {children}
    </Component>
  );
}
