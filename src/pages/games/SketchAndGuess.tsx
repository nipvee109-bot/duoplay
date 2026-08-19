import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { DrawingCanvas } from '../../components/game/DrawingCanvas';
import { sound } from '../../utils/sound';
import { Palette, Eye, ArrowRight, CheckCircle2, Clock, Sparkles, Trophy, Shuffle, RefreshCw, Send } from 'lucide-react';
import { getSafeMaxRounds, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';

interface ChainNode {
  step: number;
  type: 'prompt' | 'draw' | 'guess';
  playerId: string;
  playerName: string;
  content: string; // text or canvas dataURL
}

const PHRASES = [
  'แมวกินพิซซ่าบนดวงจันทร์ 🍕🐱',
  'หมาขับรถสปอร์ตสีแดง 🚗🐶',
  'มนุษย์ต่างดาวเต้นแอโรบิก 👽💃',
  'แพนด้ากินชานมไข่มุก 🧋🐼',
  'กระต่ายเล่นเกมคอมพิวเตอร์ 🐰🎮',
  'ช้างบินได้บนท้องฟ้า 🐘☁️',
  'ไดโนเสาร์เล่นสเก็ตบอร์ด 🛹🦖',
  'หมีใส่แว่นกันแดดไปทะเล 🏖️🐻',
  'กบกระโดดร่มลงมาจากเครื่องบิน 🪂🐸',
  'นกเพนกวินเล่นดนตรีร็อก 🎸🐧',
  'สิงโตทำอาหารในครัว 🍳🦁',
  'ปลาโลมาใส่หมวกพ่อมด 🧙‍♂️🐬',
];

const COLORS = ['#0f172a', '#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ffffff'];
const SIZES = [3, 6, 12, 24];

export function SketchAndGuess() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);

  const [guessInput, setGuessInput] = useState('');
  const [drawingUrl, setDrawingUrl] = useState('');
  const [chainNodes, setChainNodes] = useState<ChainNode[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [isRevealed, setIsRevealed] = useState(false);

  const maxRounds = getSafeMaxRounds(room, 3);
  const playerIds = Object.keys(room?.players || {});
  const allPlayers = Object.values(room?.players || {}).filter(Boolean);
  const hostInitRef = useRef(false);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const phrase = PHRASES[Math.floor(Math.random() * PHRASES.length)];
      return normalizeQuestion({
        id: `sg-${nextRoundNum}`,
        text: phrase,
      });
    },
  });

  const isAnswering = room?.gamePhase === 'answering' || room?.gamePhase === 'starting' || !room?.revealed;
  const originalPhrase = room?.currentQuestion?.text || PHRASES[0];

  // Number of steps in telephone chain (e.g. 4 players = 4 steps)
  const totalChainSteps = Math.max(3, playerIds.length);
  const activePlayerIndex = currentStep % playerIds.length;
  const activePlayerId = playerIds[activePlayerIndex] || playerId || '';
  const isActivePlayer = Boolean(playerId && playerId === activePlayerId);
  const activePlayerName = (activePlayerId && room?.players[activePlayerId]) ? room.players[activePlayerId].name : 'ผู้เล่น';

  // Step type: Even steps (0, 2, 4) = Draw, Odd steps (1, 3, 5) = Guess
  const currentStepType: 'draw' | 'guess' = currentStep % 2 === 0 ? 'draw' : 'guess';

  // Content the current active player is allowed to see:
  // Step 0: sees original phrase
  // Step > 0: sees output of step-1
  const prevNode = chainNodes[currentStep - 1];

  // Host initializes round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const phrase = PHRASES[Math.floor(Math.random() * PHRASES.length)];
      nextRound(normalizeQuestion({
        id: `sg-${(room.currentRound || 0) + 1}`,
        text: phrase,
      }));
    }
  }, [room?.gamePhase, isHost]);

  // Reset chain when new round starts
  useEffect(() => {
    if (isAnswering && room?.currentQuestion?.text) {
      setChainNodes([]);
      setCurrentStep(0);
      setIsRevealed(false);
      setTimeLeft(45);
      setGuessInput('');
    }
  }, [room?.currentRound, isAnswering, room?.currentQuestion?.text]);

  // Step timer
  useEffect(() => {
    if (isAnswering && !isRevealed) {
      setTimeLeft(45);
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            // Handle timeout auto-pass
            handleStepTimeout();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [currentStep, isAnswering, isRevealed]);

  const handleStepTimeout = () => {
    if (currentStepType === 'draw') {
      advanceChain(drawingUrl);
      setDrawingUrl('');
    } else {
      advanceChain(guessInput || 'ดูไม่ออกเลย 😂');
    }
  };

  const advanceChain = (content: string) => {
    sound.playSuccess();
    const newNode: ChainNode = {
      step: currentStep,
      type: currentStepType,
      playerId: activePlayerId,
      playerName: activePlayerName,
      content,
    };

    const nextChain = [...chainNodes, newNode];
    setChainNodes(nextChain);
    setGuessInput('');

    if (currentStep + 1 >= totalChainSteps) {
      // Chain completed! Show final transformation reveal
      setIsRevealed(true);
      submitAnswer(`ส่งต่อคำทายเสร็จสมบูรณ์ (${totalChainSteps} ขั้นตอน)`);
      if (isHost) {
        revealAnswers();
      }
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleSubmitGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guessInput.trim()) return;
    advanceChain(guessInput.trim());
  };

  if (!room || !playerId) return null;

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-xl mx-auto w-full select-none">
      {/* Header */}
      <div className="w-full flex justify-between items-center bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-xs mb-3">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center font-black">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Sketch & Guess (กระซิบส่งต่อ)</h3>
            <p className="text-xs text-slate-500 font-medium">
              รอบที่ {room.currentRound || 1}/{maxRounds} • ขั้นที่ {currentStep + 1}/{totalChainSteps}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border font-bold text-xs ${
            timeLeft <= 10 ? 'bg-rose-100 text-rose-700 border-rose-300 animate-pulse' : 'bg-slate-100 text-slate-700 border-slate-200'
          }`}>
            <Clock className="w-3.5 h-3.5" />
            <span>{timeLeft}s</span>
          </div>
        </div>
      </div>

      {/* ─── ACTIVE CHAIN PLAYING STATE ──────────────────────── */}
      {!isRevealed && (
        <div className="w-full flex-1 flex flex-col justify-between">
          {/* Active Player View */}
          {isActivePlayer ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full bg-white p-5 rounded-3xl border border-slate-200 shadow-xl space-y-4"
            >
              {/* Step 0 or Even: DRAWING PHASE */}
              {currentStepType === 'draw' ? (
                <div className="space-y-3">
                  <div className="bg-purple-50 p-3.5 rounded-2xl border border-purple-200 text-center">
                    <span className="text-xs font-black text-purple-700 uppercase tracking-wider">
                      {currentStep === 0 ? 'โจทย์ต้นฉบับที่คุณต้องวาด' : 'วาดตามคำทายของเพื่อน'}
                    </span>
                    <h2 className="text-xl font-black text-purple-900 mt-1">
                      {currentStep === 0 ? originalPhrase : `"${prevNode?.content || ''}"`}
                    </h2>
                  </div>

                  {/* Canvas Drawing Surface with Full Tool Palette */}
                  <DrawingCanvas
                    width={600}
                    height={450}
                    onStrokeEnd={(url) => setDrawingUrl(url)}
                  />

                  <Button
                    size="lg"
                    className="w-full py-5 font-black text-base bg-purple-600 hover:bg-purple-700 text-white rounded-2xl shadow-lg cursor-pointer flex items-center justify-center gap-2"
                    onClick={() => {
                      advanceChain(drawingUrl);
                      setDrawingUrl('');
                    }}
                  >
                    วาดเสร็จแล้ว ส่งต่อให้เพื่อนทาย ➔
                  </Button>
                </div>
              ) : (
                /* Odd Step: GUESSING PHASE */
                <div className="space-y-4">
                  <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200 text-center">
                    <span className="text-xs font-black text-amber-700 uppercase tracking-wider">
                      ภาพวาดจาก {prevNode?.playerName || 'เพื่อน'}
                    </span>
                    <p className="text-xs text-slate-500 mt-0.5">คุณคิดว่าเพื่อนวาดรูปอะไร? ทายข้อความสั้นๆ</p>
                  </div>

                  {/* Drawing preview from previous player */}
                  <div className="relative w-full aspect-4/3 bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden flex items-center justify-center p-2">
                    {prevNode?.content ? (
                      <img src={prevNode.content} alt="Friend drawing" className="w-full h-full object-contain" />
                    ) : (
                      <div className="text-slate-400 text-sm font-bold">ไม่มีภาพวาด</div>
                    )}
                  </div>

                  <form onSubmit={handleSubmitGuess} className="space-y-3">
                    <input
                      type="text"
                      value={guessInput}
                      onChange={(e) => setGuessInput(e.target.value)}
                      placeholder="พิมพ์สิ่งที่คุณเห็นในภาพนี้..."
                      autoFocus
                      className="w-full p-4 text-base bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-purple-500 outline-hidden font-bold"
                    />
                    <Button
                      type="submit"
                      size="lg"
                      className="w-full py-5 font-black text-base bg-amber-500 hover:bg-amber-600 text-white rounded-2xl shadow-lg cursor-pointer flex items-center justify-center gap-2"
                      disabled={!guessInput.trim()}
                    >
                      ส่งคำทายให้คนถัดไปวาดต่อ ➔
                    </Button>
                  </form>
                </div>
              )}
            </motion.div>
          ) : (
            /* Waiting for active player view (Zero Information Leakage) */
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-xl text-center space-y-6 flex-1 flex flex-col justify-center items-center"
            >
              <div className="w-16 h-16 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mx-auto shadow-inner animate-pulse">
                <Palette className="w-8 h-8" />
              </div>

              <div>
                <span className="text-xs font-black bg-purple-100 text-purple-700 px-3 py-1 rounded-full uppercase tracking-wider">
                  Secret Chain in Progress
                </span>
                <h3 className="text-xl font-black text-slate-800 mt-2">
                  กำลังเป็นตาของ <strong className="text-purple-600">{activePlayerName}</strong>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {currentStepType === 'draw' ? 'กำลังตั้งใจวาดภาพลับ...' : 'กำลังพยายามตีความภาพวาด...'}
                </p>
              </div>

              <div className="w-full max-w-xs bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                <div className="flex justify-between text-xs font-bold text-slate-600">
                  <span>ความคืบหน้าของสายโทรศัพท์</span>
                  <span>{currentStep + 1}/{totalChainSteps}</span>
                </div>
                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-purple-500 transition-all duration-300 rounded-full"
                    style={{ width: `${((currentStep + 1) / totalChainSteps) * 100}%` }}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* ─── FINAL TRANSFORMATION STORYBOARD REVEAL ───────────── */}
      {isRevealed && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full bg-white p-6 rounded-3xl border border-slate-200 shadow-xl space-y-6"
        >
          <div className="text-center space-y-1">
            <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
              <Sparkles className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-slate-800">การแปลงร่างของภาพวาด! 🎨</h2>
            <p className="text-xs text-slate-500">ดูว่าคำต้นฉบับเพี้ยนไปขนาดไหนเมื่อส่งต่อกัน</p>
          </div>

          {/* Original Prompt */}
          <div className="bg-purple-100 p-4 rounded-2xl border border-purple-300 text-center">
            <span className="text-xs font-black text-purple-700 uppercase tracking-wider">โจทย์เริ่มต้น</span>
            <div className="text-lg font-black text-purple-950 mt-0.5">{originalPhrase}</div>
          </div>

          {/* Chronological Transformation Chain */}
          <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
            {chainNodes.map((node, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.15 }}
                className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                  <div className="flex items-center gap-2">
                    <Avatar name={node.playerName} size="sm" />
                    <span>{node.playerName} ({node.type === 'draw' ? 'วาดภาพ' : 'ทายคำ'})</span>
                  </div>
                  <span className="bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-black">
                    ขั้นที่ {idx + 1}
                  </span>
                </div>

                {node.type === 'draw' ? (
                  <div className="w-full aspect-16/10 bg-white rounded-xl border border-slate-200 p-1 flex items-center justify-center overflow-hidden">
                    <img src={node.content} alt={`Step ${idx + 1}`} className="w-full h-full object-contain" />
                  </div>
                ) : (
                  <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-center font-black text-amber-900 text-base">
                    "{node.content}"
                  </div>
                )}
              </motion.div>
            ))}
          </div>

          {isHost && (
            <Button
              size="lg"
              className="w-full font-black py-6 text-base bg-purple-600 hover:bg-purple-700 text-white rounded-2xl shadow-lg cursor-pointer"
              onClick={safeNext}
              disabled={isTransitioning}
            >
              รอบถัดไป ➔
            </Button>
          )}
        </motion.div>
      )}
    </div>
  );
}
