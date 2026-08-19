import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { getTruthOrDareItems } from '../../games/questions';
import type { TruthOrDareItem } from '../../types';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { Flame, Sparkles, HelpCircle, Swords, CheckCircle2, RotateCcw } from 'lucide-react';
import { getSafeMaxRounds, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { safeAdvanceRound } from '../../games/utils/gameRecoveryUtils';

export function TruthOrDare() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);

  const [category, setCategory] = useState('all');
  const [difficulty, setDifficulty] = useState('normal');
  const [isSpinning, setIsSpinning] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const spinLockRef = useRef(false);

  const maxRounds = getSafeMaxRounds(room, 10);
  const allPlayers = Object.values(room?.players || {}).filter(Boolean);
  const playerIds = allPlayers.map((p) => p.playerId);

  // Sync state from currentQuestion
  // optionA = activePlayerId, optionB = type ('truth' | 'dare'), hint = phase ('choosing' | 'doing')
  const activePlayerId = room?.currentQuestion?.optionA || playerIds[0] || '';
  const currentTaskType = (room?.currentQuestion?.optionB as 'truth' | 'dare') || null;
  const currentPhase = room?.currentQuestion?.hint || 'settings'; // 'settings' | 'choosing' | 'doing'
  const currentTaskText = room?.currentQuestion?.text || '';

  const isActivePlayer = activePlayerId === playerId;
  const activePlayerName = room?.players[activePlayerId]?.name || 'ผู้เล่น';

  if (!room || !playerId) return null;

  const handleSpinPlayer = () => {
    if (!isHost || isSpinning || spinLockRef.current) return;
    spinLockRef.current = true;
    setIsSpinning(true);
    sound.playReaction();

    setTimeout(() => {
      const pickedId = playerIds[Math.floor(Math.random() * playerIds.length)] || playerIds[0];
      setIsSpinning(false);
      sound.playSuccess();

      nextRound(normalizeQuestion({
        id: `tod-${Date.now()}`,
        text: 'เลือก "ความจริง" หรือ "ความกล้า"?',
        optionA: pickedId,
        optionB: '',
        hint: 'choosing',
        category: category as any
      }));

      // Release spin lock after transition settles
      setTimeout(() => { spinLockRef.current = false; }, 500);
    }, 1800);
  };

  const handleChooseType = (type: 'truth' | 'dare') => {
    if (!isActivePlayer && !isHost) return;
    sound.playClick();

    const items = getTruthOrDareItems(type, category, difficulty);
    const item = items[Math.floor(Math.random() * items.length)] || {
      id: `tod-${Date.now()}`,
      type,
      text: type === 'truth' ? 'สิ่งที่รู้สึกเขินที่สุดในชีวิตคืออะไร?' : 'ทำท่าเลียนแบบสัตว์ 3 ชนิด!',
      category: 'funny',
      difficulty: 'normal'
    };

    nextRound(normalizeQuestion({
      id: item.id,
      text: item.text,
      optionA: activePlayerId,
      optionB: type,
      hint: 'doing',
      category: category as any
    }));
  };

  const handleCompleteTask = async () => {
    if (!isHost && !isActivePlayer) return; // Only host or active player can mark complete
    if (isTransitioning) return;
    sound.playSuccess();
    setIsTransitioning(true);

    const watchdog = setTimeout(() => {
      setIsTransitioning(false);
    }, 4500);

    try {
      await safeAdvanceRound({
        room,
        isHost: true, // treat active player action as authoritative for this game
        nextQuestion: normalizeQuestion({
          id: `tod-${Date.now()}`,
          text: 'เตรียมจับสลากเลือกผู้เล่นคนต่อไป',
          optionA: '',
          optionB: '',
          hint: 'settings',
          category: category as any
        }),
        maxRounds,
        nextRoundFn: nextRound,
        finishGameFn: finishGame,
      });
    } finally {
      clearTimeout(watchdog);
      setIsTransitioning(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-xl mx-auto w-full text-center">
      <div className="w-full mb-6">
        <h2 className="text-2xl font-black text-slate-800 flex items-center justify-center gap-2">
          <Flame className="w-6 h-6 text-rose-500 fill-rose-500" />
          Truth or Dare (จริงหรือกล้า)
        </h2>
        <p className="text-sm text-slate-500 font-medium">รอบที่ {room.currentRound || 1} / {maxRounds}</p>
      </div>

      {/* PHASE 1: SETTINGS & SPIN */}
      {currentPhase === 'settings' && (
        <Card className="w-full p-8 bg-white border border-slate-100 shadow-md rounded-3xl space-y-6">
          <div className="w-20 h-20 bg-rose-50 text-rose-600 rounded-3xl flex items-center justify-center mx-auto text-4xl shadow-inner">
            🎲
          </div>

          <div>
            <h3 className="text-2xl font-black text-slate-900 mb-1">จับสลากเลือกผู้เล่น</h3>
            <p className="text-slate-500 text-xs">สุ่มผู้เล่นที่จะต้องเลือกระหว่าง "ความจริง" หรือ "ความกล้า"</p>
          </div>

          <div className="space-y-3 text-left">
            <div>
              <label className="text-xs font-bold text-slate-600 mb-1.5 block">หมวดหมู่คำถาม</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'all', label: 'ทั้งหมด' },
                  { id: 'cute', label: '💕 น่ารัก' },
                  { id: 'funny', label: '😂 ฮาๆ' },
                  { id: 'deep', label: '💭 เจาะลึก' },
                  { id: 'challenge', label: '🔥 ท้าทาย' }
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer ${
                      category === c.id
                        ? 'bg-rose-500 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 mb-1.5 block">ระดับความยาก</label>
              <div className="flex gap-2">
                {[
                  { id: 'easy', label: 'ง่าย' },
                  { id: 'normal', label: 'ปานกลาง' },
                  { id: 'hard', label: 'ยากมาก' }
                ].map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDifficulty(d.id)}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                      difficulty === d.id
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {isHost ? (
            <Button
              size="lg"
              className="w-full py-6 text-lg font-black bg-rose-500 hover:bg-rose-600 text-white shadow-lg"
              onClick={handleSpinPlayer}
              disabled={isSpinning || allPlayers.length === 0}
            >
              {isSpinning ? 'กำลังสุ่มผู้เล่น...' : 'สุ่มเลือกคนโดน! 🎲'}
            </Button>
          ) : (
            <p className="text-xs text-slate-400 font-medium">รอหัวหน้าห้องกดสุ่มผู้เล่น...</p>
          )}
        </Card>
      )}

      {/* PHASE 2: CHOOSING (TRUTH OR DARE) */}
      {currentPhase === 'choosing' && (
        <Card className="w-full p-8 bg-white border border-slate-100 shadow-md rounded-3xl space-y-6">
          <div className="w-20 h-20 rounded-3xl bg-indigo-50 flex items-center justify-center mx-auto shadow-inner">
            <Avatar name={activePlayerName} size="lg" />
          </div>

          <div>
            <span className="text-xs font-black bg-rose-50 text-rose-600 px-3 py-1 rounded-full uppercase mb-2 inline-block">
              ผู้ถูกเลือกประจำรอบ
            </span>
            <h3 className="text-3xl font-black text-slate-900">{activePlayerName}</h3>
            <p className="text-slate-500 text-sm mt-1">เลือกความจริง (Truth) หรือ ความกล้า (Dare)?</p>
          </div>

          {isActivePlayer || isHost ? (
            <div className="grid grid-cols-2 gap-4 pt-2">
              <button
                type="button"
                onClick={() => handleChooseType('truth')}
                className="p-6 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white rounded-3xl font-black text-xl shadow-lg flex flex-col items-center gap-2 cursor-pointer transition-all"
              >
                <span className="text-4xl">💡</span>
                <span>TRUTH</span>
                <span className="text-xs font-normal opacity-80">ตอบความจริง</span>
              </button>

              <button
                type="button"
                onClick={() => handleChooseType('dare')}
                className="p-6 bg-rose-500 hover:bg-rose-600 active:scale-98 text-white rounded-3xl font-black text-xl shadow-lg flex flex-col items-center gap-2 cursor-pointer transition-all"
              >
                <span className="text-4xl">🔥</span>
                <span>DARE</span>
                <span className="text-xs font-normal opacity-80">ทำตามคำท้า</span>
              </button>
            </div>
          ) : (
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 text-slate-500 text-sm font-medium">
              กำลังรอ <strong className="text-slate-800 font-bold">{activePlayerName}</strong> ตัดสินใจเลือก...
            </div>
          )}
        </Card>
      )}

      {/* PHASE 3: DOING TASK */}
      {currentPhase === 'doing' && (
        <div className="w-full space-y-6">
          <Card className="w-full p-8 bg-white border border-slate-100 shadow-md rounded-3xl text-center">
            <span className={`text-xs font-black px-3.5 py-1 rounded-full uppercase mb-4 inline-block ${
              currentTaskType === 'truth' ? 'bg-indigo-50 text-indigo-700' : 'bg-rose-50 text-rose-700'
            }`}>
              {currentTaskType === 'truth' ? '💡 คำถามความจริง (Truth)' : '🔥 ภารกิจความกล้า (Dare)'}
            </span>

            <h3 className="text-2xl sm:text-3xl font-black text-slate-800 my-4 leading-relaxed">
              "{currentTaskText}"
            </h3>

            <p className="text-slate-400 text-xs font-medium mt-2">
              ให้ {activePlayerName} ปฏิบัติตามโจทย์ให้สำเร็จต่อหน้าทุกคน
            </p>
          </Card>

          {isHost || isActivePlayer ? (
            <Button
              size="lg"
              className="w-full py-6 text-lg font-black bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
              onClick={handleCompleteTask}
              disabled={isTransitioning}
            >
              <CheckCircle2 className="w-6 h-6 mr-2" /> {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : 'ทำภารกิจสำเร็จแล้ว! รอบต่อไป ➔'}
            </Button>
          ) : (
            <p className="text-sm text-slate-400 text-center font-medium py-4">⏳ รอ {activePlayerName} เสร็จภารกิจ...</p>
          )}
        </div>
      )}
    </div>
  );
}
