import React, { useState, useEffect, useRef, forwardRef, ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, HTMLAttributes } from 'react';

import { motion } from 'framer-motion';
import { Avatar } from '../ui/Avatar';
import { Player } from '@/types';

interface ScoreBoardProps {
  players: Player[];
}

export function ScoreBoard({ players }: ScoreBoardProps) {
  // Sort by score descending
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="flex flex-col gap-3 w-full">
      {sortedPlayers.map((player, index) => (
        <motion.div
          key={player.playerId}
          layout
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center p-3 bg-white rounded-2xl shadow-sm border border-slate-100"
        >
          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-sm font-bold text-slate-500 mr-3 shrink-0">
            {index + 1}
          </div>
          <Avatar name={player.name} size="sm" className="mr-3" />
          <span className="flex-1 font-medium text-slate-800 truncate">{player.name}</span>
          <div className="ml-3 flex items-baseline gap-1">
            <motion.span 
              key={player.score}
              initial={{ scale: 1.5, color: '#10b981' }}
              animate={{ scale: 1, color: '#4f46e5' }}
              className="text-xl font-bold text-indigo-600"
            >
              {player.score}
            </motion.span>
            <span className="text-xs text-slate-400 font-medium">pts</span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
