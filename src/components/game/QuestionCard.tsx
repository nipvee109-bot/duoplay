import React, { useState, useEffect, useRef, forwardRef, ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, HTMLAttributes } from 'react';

import { motion } from 'framer-motion';
import { Card } from '../ui/Card';

interface QuestionCardProps {
  question: string;
  category?: string;
}

export function QuestionCard({ question, category }: QuestionCardProps) {
  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      className="w-full"
    >
      <Card className="flex flex-col items-center justify-center min-h-[200px] text-center p-8 bg-gradient-to-br from-indigo-500 to-indigo-600 text-white border-none shadow-lg">
        {category && (
          <span className="px-3 py-1 bg-white/20 rounded-full text-xs font-medium mb-4 backdrop-blur-sm">
            {category.toUpperCase()}
          </span>
        )}
        <h2 className="text-2xl md:text-3xl font-bold leading-snug">
          {question}
        </h2>
      </Card>
    </motion.div>
  );
}
