import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { sound } from '../../utils/sound';
import { achievementService } from '../../services/achievementService';

const REACTION_LIST = ['❤️', '😂', '🔥', '👏', '😱', '🎉'];

interface FloatingEmoji {
  id: string;
  emoji: string;
  x: number;
}

export function FloatingReactions({ hideTrigger = false }: { hideTrigger?: boolean }) {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);

  const [activeEmojis, setActiveEmojis] = useState<FloatingEmoji[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  // Listen to incoming reactions from other players (using room.answers['_reaction'])
  const incomingReaction = room?.answers?.['_reaction'];

  useEffect(() => {
    if (incomingReaction && incomingReaction.startsWith('EMOJI:')) {
      const parts = incomingReaction.split(':');
      const emoji = parts[1];
      const randomX = Math.random() * 70 + 15; // 15% to 85% width

      const newId = `${Date.now()}-${Math.random()}`;
      setActiveEmojis((prev) => [...prev.slice(-10), { id: newId, emoji, x: randomX }]);

      setTimeout(() => {
        setActiveEmojis((prev) => prev.filter((item) => item.id !== newId));
      }, 2200);
    }
  }, [incomingReaction]);

  const sendReaction = (emoji: string) => {
    sound.playReaction();
    achievementService.incrementCounter('reactionsSent', 1);

    const randomX = Math.random() * 70 + 15;
    const newId = `${Date.now()}-${Math.random()}`;
    setActiveEmojis((prev) => [...prev.slice(-10), { id: newId, emoji, x: randomX }]);

    setTimeout(() => {
      setActiveEmojis((prev) => prev.filter((item) => item.id !== newId));
    }, 2200);

    // Broadcast to room
    if (playerId) {
      submitAnswer(`EMOJI:${emoji}:${Date.now()}`);
    }
  };

  return (
    <>
      {/* Floating Emojis Layer */}
      <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
        <AnimatePresence>
          {activeEmojis.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 1, y: '90vh', scale: 0.5, x: `${item.x}vw` }}
              animate={{
                opacity: [1, 1, 0],
                y: '10vh',
                scale: [0.8, 1.4, 1.2],
                rotate: [0, (Math.random() - 0.5) * 40]
              }}
              transition={{ duration: 2.2, ease: 'easeOut' }}
              className="absolute text-4xl sm:text-5xl select-none filter drop-shadow-md"
            >
              {item.emoji}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Floating Reactions Bar Trigger (Hidden in full 3D gameplay like 3d-mini-arena) */}
      {!hideTrigger && (
        <div className="fixed bottom-6 right-4 z-40 flex items-center gap-1.5 bg-white/90 backdrop-blur-md p-1.5 rounded-full shadow-lg border border-slate-200">
          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 'auto', opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                className="flex gap-1 overflow-hidden pr-1"
              >
                {REACTION_LIST.map((emoji) => (
                  <motion.button
                    key={emoji}
                    whileTap={{ scale: 1.3 }}
                    type="button"
                    onClick={() => sendReaction(emoji)}
                    className="w-10 h-10 flex items-center justify-center text-2xl hover:scale-125 transition-transform cursor-pointer"
                  >
                    {emoji}
                  </motion.button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
              isOpen ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <span className="text-xl">{isOpen ? '✕' : '✨'}</span>
          </button>
        </div>
      )}
    </>
  );
}
