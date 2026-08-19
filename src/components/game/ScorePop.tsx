import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export type ScorePopType = 'correct' | 'wrong' | 'bonus' | 'combo' | 'miss' | 'perfect' | 'great' | 'timeout';

interface ScorePopItem {
  id: number;
  text: string;
  type: ScorePopType;
}

interface ScorePopProps {
  /** Trigger a new pop by incrementing this value */
  trigger: number;
  /** Points to display (e.g., +100) */
  points?: number;
  /** Type of feedback */
  type?: ScorePopType;
  /** Custom text override */
  customText?: string;
  /** Combo multiplier */
  combo?: number;
}

const TYPE_CONFIG: Record<ScorePopType, { emoji: string; color: string; defaultText: string }> = {
  correct: { emoji: '✓', color: 'text-emerald-500', defaultText: 'ถูกต้อง!' },
  wrong: { emoji: '✗', color: 'text-rose-500', defaultText: 'ผิด' },
  bonus: { emoji: '⚡', color: 'text-amber-500', defaultText: 'โบนัส!' },
  combo: { emoji: '🔥', color: 'text-orange-500', defaultText: 'COMBO' },
  miss: { emoji: '−', color: 'text-slate-400', defaultText: 'พลาด' },
  perfect: { emoji: '💎', color: 'text-violet-500', defaultText: 'PERFECT!' },
  great: { emoji: '⭐', color: 'text-yellow-500', defaultText: 'GREAT!' },
  timeout: { emoji: '⏱', color: 'text-slate-500', defaultText: 'หมดเวลา' },
};

let popIdCounter = 0;

export function ScorePop({ trigger, points, type = 'correct', customText, combo }: ScorePopProps) {
  const [pops, setPops] = useState<ScorePopItem[]>([]);

  useEffect(() => {
    if (trigger <= 0) return;

    const config = TYPE_CONFIG[type];
    let text = customText || '';

    if (!text) {
      if (points !== undefined && points !== 0) {
        const sign = points > 0 ? '+' : '';
        text = `${config.emoji} ${sign}${points}`;
      } else {
        text = `${config.emoji} ${config.defaultText}`;
      }
    }

    if (combo && combo > 1) {
      text += ` × ${combo}`;
    }

    const newPop: ScorePopItem = { id: ++popIdCounter, text, type };
    setPops((prev) => [...prev.slice(-3), newPop]); // Keep max 4

    // Auto-remove after animation
    const timer = setTimeout(() => {
      setPops((prev) => prev.filter((p) => p.id !== newPop.id));
    }, 1200);

    return () => clearTimeout(timer);
  }, [trigger]);

  return (
    <div className="pointer-events-none fixed top-1/3 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-1">
      <AnimatePresence>
        {pops.map((pop) => {
          const config = TYPE_CONFIG[pop.type];
          return (
            <motion.div
              key={pop.id}
              initial={{ opacity: 0, y: 20, scale: 0.7 }}
              animate={{ opacity: 1, y: -30, scale: 1 }}
              exit={{ opacity: 0, y: -80, scale: 0.5 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className={`text-3xl sm:text-4xl font-black ${config.color} select-none whitespace-nowrap`}
              style={{
                textShadow: '0 2px 12px rgba(0,0,0,0.15)',
              }}
            >
              {pop.text}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
