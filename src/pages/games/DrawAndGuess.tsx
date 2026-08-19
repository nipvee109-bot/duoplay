import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { DrawingCanvas } from '../../components/game/DrawingCanvas';
import { getDrawAndGuessWords } from '../../games/questions';
import { sound } from '../../utils/sound';
import { Pencil, RotateCcw, CheckCircle2, Clock, Send, Eye, Sparkles } from 'lucide-react';
import { getSafeMaxRounds, getSafeQuestionIndex, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

const COLORS = ['#0f172a', '#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ffffff'];
const SIZES = [3, 6, 12, 24];

export function DrawAndGuess() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(SIZES[1]);
  const [isEraser, setIsEraser] = useState(false);

  const [guessInput, setGuessInput] = useState('');
  const [chatLog, setChatLog] = useState<{ name: string; text: string; isCorrect?: boolean }[]>([]);
  const [timeLeft, setTimeLeft] = useState(80);

  const maxRounds = getSafeMaxRounds(room, 10);
  const playerIds = Object.keys(room?.players || {});
  const hostInitRef = useRef(false);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('draw-and-guess', room?.roomId, room?.gameSessionId);
      const q = getNextSessionContent('draw-and-guess', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
      const currentDrawerId = playerIds[(nextRoundNum - 1) % Math.max(1, playerIds.length)] || playerId;
      return normalizeQuestion({
        ...q,
        optionA: currentDrawerId,
      });
    }
  });

  const drawerId = room?.currentQuestion?.optionA || playerIds[0] || '';
  const isDrawer = playerId === drawerId;
  const drawerPlayer = room?.players[drawerId];
  const drawerName = drawerPlayer?.name || 'หัวหน้าห้อง';

  const secretWord = room?.currentQuestion?.text || 'บ้าน';
  const isAnswering = room?.gamePhase === 'answering' || !room?.revealed;
  const isRevealing = Boolean(room?.revealed || room?.gamePhase === 'revealing');

  // Start round 1 automatically
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('draw-and-guess', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('draw-and-guess', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      const firstDrawerId = playerIds[0] || playerId;
      nextRound(normalizeQuestion({
        ...q,
        optionA: firstDrawerId,
      }));
    }
  }, [room?.gamePhase, isHost]);

  // Sync timer
  useEffect(() => {
    if (isAnswering) {
      setTimeLeft(80);
      const interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            revealAnswers();
            return 0;
          }
          if (prev <= 5) sound.playBeep(false);
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [room?.currentRound, isAnswering]);

  if (!room || !playerId) return null;

  const startNewRound = () => {
    if (!isHost || isTransitioning) return;
    setChatLog([]);
    setGuessInput('');
    safeNext();
  };

  // Canvas drawing functions
  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawer || !isAnswering || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !isDrawer || !isAnswering || !canvasRef.current) return;
    if ('touches' in e) e.preventDefault();
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.strokeStyle = isEraser ? '#ffffff' : color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawer || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (ctx) ctx.closePath();
    setIsDrawing(false);

    try {
      const dataUrl = canvasRef.current.toDataURL('image/webp', 0.5);
      submitAnswer(`IMG:${dataUrl}`);
    } catch {}
  };

  const clearCanvas = () => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      submitAnswer('IMG:CLEARED');
    }
  };

  const handleGuessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanGuess = guessInput.trim();
    if (!cleanGuess) return;

    const currentPlayerName = room.players[playerId]?.name || 'คุณ';
    const isCorrect = cleanGuess.toLowerCase() === secretWord.toLowerCase();

    if (isCorrect) {
      sound.playSuccess();
      setChatLog((prev) => [...prev, { name: currentPlayerName, text: `ทายถูกแล้ว! คำตอบคือ "${secretWord}" 🎉`, isCorrect: true }]);
      
      const newScores = { ...(room.scores || {}) };
      newScores[playerId] = (newScores[playerId] || 0) + 1;
      if (drawerId) newScores[drawerId] = (newScores[drawerId] || 0) + 1;
      updateScores(newScores);

      revealAnswers();
    } else {
      sound.playClick();
      setChatLog((prev) => [...prev, { name: currentPlayerName, text: cleanGuess, isCorrect: false }]);
    }

    setGuessInput('');
  };

  const lastCanvasData = room.answers[drawerId] || '';
  const viewerImageUrl = lastCanvasData.startsWith('IMG:') && lastCanvasData !== 'IMG:CLEARED'
    ? lastCanvasData.replace('IMG:', '')
    : null;

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-4xl mx-auto w-full">
      {/* Game Header */}
      <div className="w-full flex justify-between items-center mb-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Pencil className="w-5 h-5 text-indigo-500" />
            วาดแล้วทาย (Draw & Guess)
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            รอบที่ {room.currentRound || 1} / {maxRounds} • คนวาด: <span className="font-bold text-indigo-600">{drawerName}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-indigo-50 text-indigo-700 font-bold px-3.5 py-1.5 rounded-full text-sm">
            <Clock className="w-4 h-4 mr-1.5 animate-pulse" /> {timeLeft}s
          </div>
          {isAnswering && (
            <Button size="sm" variant="outline" onClick={() => revealAnswers()}>
              เฉลยคำตอบ
            </Button>
          )}
        </div>
      </div>

      {/* Starting View fallback if round hasn't begun */}
      {!room.currentQuestion && (
        <div className="w-full bg-white p-8 rounded-3xl text-center border border-slate-100 shadow-sm">
          <p className="text-slate-500 mb-4">กำลังเตรียมกระดานวาดรูป...</p>
          {isHost && (
            <Button size="lg" onClick={startNewRound} className="w-full">
              เริ่มรอบแรก 🎨
            </Button>
          )}
        </div>
      )}

      {/* Playing / Answering Phase */}
      {isAnswering && room.currentQuestion && (
        <div className="w-full grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1">
          {/* Left: Canvas Area */}
          <div className="lg:col-span-2 flex flex-col bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            {/* Secret word bar */}
            <div className="bg-indigo-50 px-4 py-3 border-b border-indigo-100 flex justify-between items-center">
              {isDrawer ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold bg-indigo-600 text-white px-2 py-0.5 rounded">โจทย์ของคุณ</span>
                  <span className="font-black text-indigo-900 text-lg tracking-wide">{secretWord}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-indigo-600" />
                  <span className="text-sm font-bold text-indigo-900">กำลังดูภาพวาดจาก {drawerName}</span>
                </div>
              )}
            </div>

            {/* Drawing Canvas / Viewer */}
            <div className="p-3 bg-white">
              {isDrawer ? (
                <DrawingCanvas
                  width={600}
                  height={450}
                  onStrokeEnd={(dataUrl) => {
                    submitAnswer('IMG:' + dataUrl);
                  }}
                />
              ) : (
                <div className="relative w-full aspect-4/3 bg-white rounded-2xl border-2 border-slate-200 shadow-inner flex items-center justify-center p-2">
                  {viewerImageUrl ? (
                    <img src={viewerImageUrl} alt="Drawing" className="max-w-full max-h-full object-contain pointer-events-none" />
                  ) : (
                    <div className="text-center p-6">
                      <Pencil className="w-10 h-10 text-indigo-300 mx-auto mb-2 animate-bounce" />
                      <p className="text-slate-400 font-medium">{drawerName} กำลังเริ่มวาดภาพ...</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Guessing & Chat Feed */}
          <div className="flex flex-col bg-white rounded-3xl shadow-sm border border-slate-100 p-4 h-[420px]">
            <h4 className="font-bold text-slate-700 text-sm mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              กล่องทายคำตอบ
            </h4>

            {/* Chat message stream */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 mb-3">
              {chatLog.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-8">พิมพ์ทายคำตอบด้านล่างได้เลย!</p>
              )}
              {chatLog.map((msg, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl text-sm ${
                    msg.isCorrect
                      ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 font-bold'
                      : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className="font-bold text-slate-900 mr-1.5">{msg.name}:</span>
                  {msg.text}
                </div>
              ))}
            </div>

            {/* Guess input */}
            {!isDrawer ? (
              <form onSubmit={handleGuessSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={guessInput}
                  onChange={(e) => setGuessInput(e.target.value)}
                  placeholder="พิมพ์ทายที่นี่..."
                  className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:border-indigo-500 outline-hidden"
                />
                <Button type="submit" size="sm" disabled={!guessInput.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            ) : (
              <p className="text-xs text-indigo-500 font-medium text-center py-2 bg-indigo-50 rounded-xl">
                คุณกำลังวาดรูป รอเพื่อนทายคำตอบ 🎨
              </p>
            )}
          </div>
        </div>
      )}

      {/* Revealing / Answer Reveal Phase */}
      {isRevealing && (
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="w-full bg-white p-8 rounded-3xl border border-slate-100 shadow-sm text-center">
          <span className="text-xs font-bold text-indigo-500 bg-indigo-50 px-3 py-1 rounded-full uppercase mb-2 inline-block">
            เฉลยคำศัพท์
          </span>
          <h3 className="text-4xl font-black text-indigo-600 my-4">{secretWord}</h3>

          <div className="max-w-md mx-auto my-6 space-y-2">
            <h4 className="font-bold text-slate-700 text-sm mb-3">คะแนนของผู้เล่นทุกคน:</h4>
            {playerIds.map((pId) => {
              const p = room.players[pId];
              return (
                <div key={pId} className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <Avatar name={p?.name || 'Player'} size="sm" />
                    <span className="font-bold text-slate-800">{p?.name}</span>
                  </div>
                  <span className="font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-xl text-sm">
                    {room.scores[pId] || 0} แต้ม
                  </span>
                </div>
              );
            })}
          </div>

          {isHost ? (
            <Button size="lg" className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg disabled:opacity-60 disabled:cursor-not-allowed" onClick={startNewRound} disabled={isTransitioning}>
              {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : (room.currentRound >= maxRounds ? 'ดูสรุปผลผู้ชนะ 🏆' : 'รอบถัดไป ➔')}
            </Button>
          ) : (
            <p className="text-sm text-slate-400 text-center font-medium py-4">⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...</p>
          )}
        </motion.div>
      )}
    </div>
  );
}
