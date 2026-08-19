import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, ChevronDown, ChevronUp, Crown, Medal } from 'lucide-react';
import { useRoomStore } from '../../store/roomStore';
import { Avatar } from '../ui/Avatar';

export function MiniScoreboard() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const [isOpen, setIsOpen] = useState(false);

  if (!room || !room.players) return null;

  const playersList = Object.values(room.players)
    .filter(Boolean)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  const myRank = playersList.findIndex((p) => p.playerId === playerId) + 1;
  const myPlayer = room.players[playerId || ''];

  return (
    <div className="relative z-20">
      {/* Mobile Toggle Pill / Desktop Badge */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="เปิดปิดตารางคะแนนย่อ"
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-xs border border-slate-200 shadow-xs hover:bg-slate-50 transition-all text-xs font-bold text-slate-700 cursor-pointer"
      >
        <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
        <span className="hidden sm:inline">คะแนน:</span>
        <span className="text-indigo-600 font-black">
          {myPlayer ? `${myPlayer.score || 0} แต้ม (#${myRank})` : `${playersList[0]?.score || 0} แต้ม`}
        </span>
        {isOpen ? <ChevronUp className="w-3 h-3 text-slate-400" /> : <ChevronDown className="w-3 h-3 text-slate-400" />}
      </button>

      {/* Dropdown / Floating Panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop for mobile */}
            <div
              className="fixed inset-0 z-30 bg-transparent sm:hidden"
              onClick={() => setIsOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="absolute right-0 top-full mt-2 w-64 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-100 p-3 z-40"
            >
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Trophy className="w-3 h-3 text-amber-500" /> อันดับคะแนนสด
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  {playersList.length} ผู้เล่น
                </span>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {playersList.map((player, idx) => {
                  const isMe = player.playerId === playerId;
                  return (
                    <div
                      key={player.playerId}
                      className={`flex items-center justify-between p-1.5 rounded-xl transition-colors ${
                        isMe ? 'bg-indigo-50/80 border border-indigo-100 font-bold' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-4 text-center text-xs font-black text-slate-400 shrink-0">
                          {idx === 0 ? '👑' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`}
                        </span>
                        <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold uppercase text-slate-700 shrink-0">
                          {player.name ? player.name.charAt(0) : '?'}
                        </div>
                        <span className="text-xs truncate text-slate-700 max-w-[90px]">
                          {player.name} {isMe && '(คุณ)'}
                        </span>
                      </div>

                      <span className="text-xs font-black text-indigo-600 shrink-0">
                        {player.score || 0}
                      </span>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
