import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import {
  Pencil,
  RotateCcw,
  CheckCircle2,
  Clock,
  Send,
  Eye,
  Sparkles,
  Paintbrush,
  Minus,
  Square,
  Circle,
  Eraser,
  Undo2,
  Trash2,
} from 'lucide-react';
import { getSafeMaxRounds, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';

export interface DrawPoint {
  x: number;
  y: number;
}

export interface DrawStroke {
  id: string;
  tool: 'brush' | 'pencil' | 'line' | 'rectangle' | 'circle' | 'eraser';
  color: string;
  size: number;
  points: DrawPoint[];
}

export interface DrawAndGuessSyncData {
  revision: number;
  updatedAt: number;
  playerId: string;
  round: number;
  clearedAt?: number;
  strokes: DrawStroke[];
}

const COLORS = [
  '#0f172a', // Black
  '#ef4444', // Red
  '#3b82f6', // Blue
  '#10b981', // Green
  '#f59e0b', // Amber / Yellow
  '#ec4899', // Pink
  '#8b5cf6', // Purple
  '#ffffff', // White
];

const BRUSH_SIZES = [
  { label: 'S', size: 3 },
  { label: 'M', size: 6 },
  { label: 'L', size: 12 },
  { label: 'XL', size: 24 },
];

const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 450;

function renderStrokesToContext(ctx: CanvasRenderingContext2D, strokes: DrawStroke[], width: number, height: number) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  strokes.forEach((stroke) => {
    if (!stroke.points || stroke.points.length === 0) return;

    if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = stroke.size * 2;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.tool === 'pencil' ? 2 : stroke.size;
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (stroke.tool === 'brush' || stroke.tool === 'pencil' || stroke.tool === 'eraser') {
      ctx.beginPath();
      const first = stroke.points[0];
      ctx.moveTo(first.x, first.y);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.stroke();
    } else if (stroke.tool === 'line' && stroke.points.length >= 2) {
      const p1 = stroke.points[0];
      const p2 = stroke.points[stroke.points.length - 1];
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    } else if (stroke.tool === 'rectangle' && stroke.points.length >= 2) {
      const p1 = stroke.points[0];
      const p2 = stroke.points[stroke.points.length - 1];
      const x = Math.min(p1.x, p2.x);
      const y = Math.min(p1.y, p2.y);
      const w = Math.abs(p2.x - p1.x);
      const h = Math.abs(p2.y - p1.y);
      ctx.strokeRect(x, y, w, h);
    } else if (stroke.tool === 'circle' && stroke.points.length >= 2) {
      const p1 = stroke.points[0];
      const p2 = stroke.points[stroke.points.length - 1];
      const radiusX = Math.abs(p2.x - p1.x) / 2;
      const radiusY = Math.abs(p2.y - p1.y) / 2;
      const centerX = Math.min(p1.x, p2.x) + radiusX;
      const centerY = Math.min(p1.y, p2.y) + radiusY;
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
      ctx.stroke();
    }
  });
}

export function DrawAndGuess() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);

  const drawerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewerCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Tools & Styling State
  const [currentTool, setCurrentTool] = useState<'brush' | 'pencil' | 'line' | 'rectangle' | 'circle' | 'eraser'>('brush');
  const [currentColor, setCurrentColor] = useState<string>(COLORS[0]);
  const [currentSize, setCurrentSize] = useState<number>(6);

  // Local Drawing State
  const [isDrawing, setIsDrawing] = useState(false);
  const localStrokesRef = useRef<DrawStroke[]>([]);
  const currentStrokeRef = useRef<DrawStroke | null>(null);
  const revisionRef = useRef<number>(0);
  const syncTimeoutRef = useRef<any>(null);
  const writesCountRef = useRef<number>(0);
  const lastRateCheckRef = useRef<number>(Date.now());

  // Remote Viewer State
  const [remoteStrokes, setRemoteStrokes] = useState<DrawStroke[]>([]);

  // Guessing & Chat State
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
    },
  });

  const drawerId = room?.currentQuestion?.optionA || playerIds[0] || '';
  const isDrawer = playerId === drawerId;
  const drawerPlayer = room?.players[drawerId];
  const drawerName = drawerPlayer?.name || 'หัวหน้าห้อง';

  const secretWord = room?.currentQuestion?.text || 'บ้าน';
  const isAnswering = room?.gamePhase === 'answering' || !room?.revealed;
  const isRevealing = Boolean(room?.revealed || room?.gamePhase === 'revealing');

  // ─── 1. Firebase Synchronization Helper ─────────────────────────────
  const syncStrokesToFirebase = useCallback(
    (strokes: DrawStroke[], isImmediate: boolean = false) => {
      if (!room?.roomId || !playerId || !isDrawer) return;
      const now = Date.now();

      const doWrite = async () => {
        revisionRef.current += 1;
        const currentRev = revisionRef.current;
        const syncPayload: DrawAndGuessSyncData = {
          revision: currentRev,
          updatedAt: now,
          playerId,
          round: room.currentRound || 1,
          strokes,
        };

        const payloadJson = JSON.stringify(cleanFirebasePayload(syncPayload));
        console.log(`[DRAW_SUBMIT_ENTRY]
playerId=${playerId}
roomId=${room.roomId}
canvasWidth=${CANVAS_WIDTH}
canvasHeight=${CANVAS_HEIGHT}`);

        console.log(`[DRAW_PAYLOAD]
type=strokes
size=${strokes.length}
length=${payloadJson.length}`);

        const writePath = `rooms/${room.roomId}/gameSpecificState/drawAndGuess`;
        console.log(`[DRAW_WRITE]
path=${writePath}
payloadSize=${payloadJson.length}`);

        console.log(`[DRAW_SYNC_WRITE]
path=${writePath}
playerId=${playerId}
revision=${currentRev}
strokeCount=${strokes.length}`);

        try {
          const fb = getSharedFirebase();
          if (fb) {
            await fb.set(fb.ref(fb.db, writePath), cleanFirebasePayload(syncPayload));
            console.log(`[DRAW_WRITE_RESULT]
success=true
errorCode=none
errorMessage=none`);
          }
        } catch (err: any) {
          console.warn(`[DRAW_WRITE_RESULT]
success=false
errorCode=${err?.code || 'ERROR'}
errorMessage=${err?.message || String(err)}`);
        }

        writesCountRef.current += 1;
        if (now - lastRateCheckRef.current >= 1000) {
          const durationSec = (now - lastRateCheckRef.current) / 1000;
          const rate = writesCountRef.current / durationSec;
          console.log(`[DRAW_SYNC_RATE]
writesPerSecond=${rate.toFixed(1)}`);
          writesCountRef.current = 0;
          lastRateCheckRef.current = now;
        }
      };

      if (isImmediate) {
        if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
        syncTimeoutRef.current = null;
        doWrite();
      } else {
        if (!syncTimeoutRef.current) {
          syncTimeoutRef.current = setTimeout(() => {
            syncTimeoutRef.current = null;
            doWrite();
          }, 80); // ~12 FPS smooth network broadcast
        }
      }
    },
    [room?.roomId, room?.currentRound, playerId, isDrawer]
  );

  // ─── 2. Realtime Listener for Viewers (Non-Drawers) ─────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const syncPath = `rooms/${room.roomId}/gameSpecificState/drawAndGuess`;
    console.log(`[DRAW_SYNC_LISTENER]
path=${syncPath}
roomId=${room.roomId}`);

    const drawRef = fb.ref(fb.db, syncPath);
    let lastReceivedRevision = 0;

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val: DrawAndGuessSyncData = snapshot.val();
        if (val) {
          console.log(`[DRAW_SYNC_RECEIVE]
playerId=${val.playerId}
revision=${val.revision}
strokeCount=${val.strokes ? val.strokes.length : 0}`);

          if (!isDrawer) {
            if (val.revision >= lastReceivedRevision) {
              lastReceivedRevision = val.revision;
              setRemoteStrokes(val.strokes || []);
            }
          }
        }
      } else {
        if (!isDrawer) {
          setRemoteStrokes([]);
        }
      }
    };

    fb.onValue(drawRef, listener);
    return () => {
      try {
        fb.off(drawRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, isDrawer]);

  // ─── 3. Render Remote Strokes onto Viewer Canvas ───────────────────
  useEffect(() => {
    if (isDrawer || !viewerCanvasRef.current) return;
    const canvas = viewerCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      renderStrokesToContext(ctx, remoteStrokes, canvas.width, canvas.height);
    }
  }, [remoteStrokes, isDrawer]);

  // ─── 4. Round Start & Reset Logic ──────────────────────────────────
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
      nextRound(
        normalizeQuestion({
          ...q,
          optionA: firstDrawerId,
        })
      );
    }
  }, [room?.gamePhase, isHost]);

  useEffect(() => {
    if (isAnswering) {
      localStrokesRef.current = [];
      currentStrokeRef.current = null;
      revisionRef.current = 0;
      setRemoteStrokes([]);
      setChatLog([]);
      setGuessInput('');

      console.log(`[DRAW_RESET]
roomId=${room?.roomId || 'none'}
gameRound=${room?.currentRound || 1}
reason=round_start`);

      if (drawerCanvasRef.current) {
        const ctx = drawerCanvasRef.current.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        }
      }

      if (isHost && isDrawer) {
        syncStrokesToFirebase([], true);
      }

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
  }, [room?.currentRound, isAnswering, isDrawer, isHost, syncStrokesToFirebase]);

  // ─── 5. Drawer Canvas Mouse / Touch Handlers ───────────────────────
  const getCoordinates = (e: React.MouseEvent | React.TouchEvent): DrawPoint => {
    const canvas = drawerCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: Math.round((clientX - rect.left) * scaleX),
      y: Math.round((clientY - rect.top) * scaleY),
    };
  };

  const handlePointerStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawer || !isAnswering || !drawerCanvasRef.current) return;
    if ('touches' in e) e.preventDefault();

    const pt = getCoordinates(e);
    setIsDrawing(true);

    const newStroke: DrawStroke = {
      id: `s_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      tool: currentTool,
      color: currentColor,
      size: currentSize,
      points: [pt],
    };
    currentStrokeRef.current = newStroke;

    const ctx = drawerCanvasRef.current.getContext('2d');
    if (!ctx) return;

    if (currentTool === 'brush' || currentTool === 'pencil' || currentTool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      if (currentTool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = currentSize * 2;
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = currentColor;
        ctx.lineWidth = currentTool === 'pencil' ? 2 : currentSize;
      }
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  };

  const handlePointerMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !isDrawer || !isAnswering || !currentStrokeRef.current || !drawerCanvasRef.current) return;
    if ('touches' in e) e.preventDefault();

    const pt = getCoordinates(e);
    currentStrokeRef.current.points.push(pt);

    const ctx = drawerCanvasRef.current.getContext('2d');
    const pCanvas = previewCanvasRef.current;
    if (!ctx || !pCanvas) return;
    const pCtx = pCanvas.getContext('2d');
    if (!pCtx) return;

    if (currentTool === 'brush' || currentTool === 'pencil' || currentTool === 'eraser') {
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else {
      // Shape Preview on Overlay Canvas
      pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
      pCtx.strokeStyle = currentColor;
      pCtx.lineWidth = currentSize;
      pCtx.lineCap = 'round';
      pCtx.lineJoin = 'round';

      const start = currentStrokeRef.current.points[0];
      if (currentTool === 'line') {
        pCtx.beginPath();
        pCtx.moveTo(start.x, start.y);
        pCtx.lineTo(pt.x, pt.y);
        pCtx.stroke();
      } else if (currentTool === 'rectangle') {
        const x = Math.min(start.x, pt.x);
        const y = Math.min(start.y, pt.y);
        const w = Math.abs(pt.x - start.x);
        const h = Math.abs(pt.y - start.y);
        pCtx.strokeRect(x, y, w, h);
      } else if (currentTool === 'circle') {
        const radiusX = Math.abs(pt.x - start.x) / 2;
        const radiusY = Math.abs(pt.y - start.y) / 2;
        const centerX = Math.min(start.x, pt.x) + radiusX;
        const centerY = Math.min(start.y, pt.y) + radiusY;
        pCtx.beginPath();
        pCtx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
        pCtx.stroke();
      }
    }

    // Incremental network sync broadcast (~10Hz)
    syncStrokesToFirebase([...localStrokesRef.current, currentStrokeRef.current], false);
  };

  const handlePointerEnd = () => {
    if (!isDrawing || !isDrawer || !currentStrokeRef.current || !drawerCanvasRef.current) return;
    setIsDrawing(false);

    const ctx = drawerCanvasRef.current.getContext('2d');
    const pCanvas = previewCanvasRef.current;
    if (ctx && pCanvas) {
      const pCtx = pCanvas.getContext('2d');
      if (pCtx) {
        if (currentTool === 'line' || currentTool === 'rectangle' || currentTool === 'circle') {
          ctx.globalCompositeOperation = 'source-over';
          ctx.drawImage(pCanvas, 0, 0);
          pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
        }
      }
    }

    localStrokesRef.current.push(currentStrokeRef.current);
    currentStrokeRef.current = null;

    // Immediate commit on stroke end
    syncStrokesToFirebase(localStrokesRef.current, true);
  };

  // Undo Last Stroke
  const handleUndo = () => {
    if (!isDrawer || localStrokesRef.current.length === 0) return;
    localStrokesRef.current.pop();
    sound.playClick();

    if (drawerCanvasRef.current) {
      const ctx = drawerCanvasRef.current.getContext('2d');
      if (ctx) {
        renderStrokesToContext(ctx, localStrokesRef.current, CANVAS_WIDTH, CANVAS_HEIGHT);
      }
    }
    syncStrokesToFirebase(localStrokesRef.current, true);
  };

  // Clear Canvas
  const handleClear = () => {
    if (!isDrawer) return;
    localStrokesRef.current = [];
    currentStrokeRef.current = null;
    sound.playClick();

    console.log(`[DRAW_RESET]
roomId=${room?.roomId || 'none'}
gameRound=${room?.currentRound || 1}
reason=drawer_clear`);

    if (drawerCanvasRef.current) {
      const ctx = drawerCanvasRef.current.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }
    }
    syncStrokesToFirebase([], true);
  };

  // ─── 6. Guessing & Answer Checking ────────────────────────────────
  const handleGuessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanGuess = guessInput.trim();
    if (!cleanGuess || !playerId) return;

    const currentPlayerName = room?.players[playerId]?.name || 'คุณ';
    const isCorrect = cleanGuess.toLowerCase() === secretWord.toLowerCase();

    if (isCorrect) {
      sound.playSuccess();
      setChatLog((prev) => [
        ...prev,
        { name: currentPlayerName, text: `ทายถูกแล้ว! คำตอบคือ "${secretWord}" 🎉`, isCorrect: true },
      ]);

      const newScores = { ...(room?.scores || {}) };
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

  const startNewRound = () => {
    if (!isHost || isTransitioning) return;
    setChatLog([]);
    setGuessInput('');
    safeNext();
  };

  if (!room || !playerId) return null;

  return (
    <div className="flex-1 flex flex-col items-center p-3 sm:p-4 max-w-4xl mx-auto w-full select-none">
      {/* ─── Header ────────────────────────────────────────────── */}
      <div className="w-full flex justify-between items-center mb-4 bg-white p-3.5 sm:p-4 rounded-2xl shadow-xs border border-slate-100">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-800 flex items-center gap-2">
            <Pencil className="w-5 h-5 text-indigo-500" />
            วาดแล้วทาย (Draw & Guess)
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            รอบที่ {room.currentRound || 1} / {maxRounds} • คนวาด:{' '}
            <span className="font-bold text-indigo-600">{drawerName}</span>
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center bg-indigo-50 text-indigo-700 font-bold px-3 py-1.5 rounded-full text-xs sm:text-sm border border-indigo-100">
            <Clock className="w-4 h-4 mr-1.5 animate-pulse" /> {timeLeft}s
          </div>
          {isAnswering && isHost && (
            <Button size="sm" variant="outline" onClick={() => revealAnswers()} className="text-xs font-bold">
              เฉลย
            </Button>
          )}
        </div>
      </div>

      {/* ─── Playing Phase ─────────────────────────────────────── */}
      {isAnswering && room.currentQuestion && (
        <div className="w-full grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1">
          {/* Left: Canvas Area */}
          <div className="lg:col-span-2 flex flex-col bg-white rounded-3xl shadow-xs border border-slate-100 overflow-hidden">
            {/* Secret word bar */}
            <div className="bg-indigo-50 px-4 py-2.5 border-b border-indigo-100 flex justify-between items-center">
              {isDrawer ? (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold bg-indigo-600 text-white px-2 py-0.5 rounded-md">โจทย์ของคุณ</span>
                  <span className="font-black text-indigo-950 text-base sm:text-lg tracking-wide">{secretWord}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs sm:text-sm font-bold text-indigo-900">กำลังดูภาพวาดจาก {drawerName}</span>
                </div>
              )}
            </div>

            {/* Drawing Canvas Area */}
            <div className="p-3 sm:p-4 bg-slate-50 flex flex-col items-center">
              {isDrawer ? (
                <div className="flex flex-col gap-3 w-full max-w-xl">
                  {/* Drawing Toolbar */}
                  <div className="bg-white p-2.5 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
                    {/* Tool Selection */}
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                        <button
                          type="button"
                          onClick={() => setCurrentTool('brush')}
                          className={`p-2 rounded-lg transition-all ${
                            currentTool === 'brush' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                          }`}
                          title="พู่กัน"
                        >
                          <Paintbrush size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentTool('pencil')}
                          className={`p-2 rounded-lg transition-all ${
                            currentTool === 'pencil' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                          }`}
                          title="ดินสอ"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentTool('line')}
                          className={`p-2 rounded-lg transition-all ${
                            currentTool === 'line' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                          }`}
                          title="เส้นตรง"
                        >
                          <Minus size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentTool('rectangle')}
                          className={`p-2 rounded-lg transition-all ${
                            currentTool === 'rectangle' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                          }`}
                          title="สี่เหลี่ยม"
                        >
                          <Square size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentTool('circle')}
                          className={`p-2 rounded-lg transition-all ${
                            currentTool === 'circle' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                          }`}
                          title="วงกลม"
                        >
                          <Circle size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentTool('eraser')}
                          className={`p-2 rounded-lg transition-all ${
                            currentTool === 'eraser' ? 'bg-white text-rose-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                          }`}
                          title="ยางลบ"
                        >
                          <Eraser size={16} />
                        </button>
                      </div>

                      {/* Brush Size Selector */}
                      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                        {BRUSH_SIZES.map((b) => (
                          <button
                            key={b.label}
                            type="button"
                            onClick={() => setCurrentSize(b.size)}
                            className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-bold transition-all ${
                              currentSize === b.size ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>

                      {/* Undo / Clear Actions */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={handleUndo}
                          className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                          title="ย้อนกลับ"
                        >
                          <Undo2 size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={handleClear}
                          className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                          title="ล้างทั้งหมด"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    {/* Color Palette */}
                    {currentTool !== 'eraser' && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-100">
                        {COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setCurrentColor(c)}
                            style={{ backgroundColor: c }}
                            className={`w-7 h-7 rounded-full border-2 transition-transform ${
                              currentColor === c ? 'scale-110 border-indigo-500 ring-2 ring-indigo-200' : 'border-slate-200 hover:scale-105'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Interactive Drawing Canvas */}
                  <div className="relative w-full aspect-4/3 bg-white rounded-2xl border-2 border-slate-200 shadow-inner overflow-hidden touch-none">
                    <canvas
                      ref={drawerCanvasRef}
                      width={CANVAS_WIDTH}
                      height={CANVAS_HEIGHT}
                      onMouseDown={handlePointerStart}
                      onMouseMove={handlePointerMove}
                      onMouseUp={handlePointerEnd}
                      onMouseLeave={handlePointerEnd}
                      onTouchStart={handlePointerStart}
                      onTouchMove={handlePointerMove}
                      onTouchEnd={handlePointerEnd}
                      className="absolute inset-0 w-full h-full cursor-crosshair"
                    />
                    <canvas
                      ref={previewCanvasRef}
                      width={CANVAS_WIDTH}
                      height={CANVAS_HEIGHT}
                      className="absolute inset-0 w-full h-full pointer-events-none"
                    />
                  </div>
                </div>
              ) : (
                /* Non-drawer Realtime Viewer Canvas */
                <div className="relative w-full max-w-xl aspect-4/3 bg-white rounded-2xl border-2 border-slate-200 shadow-inner overflow-hidden flex items-center justify-center">
                  <canvas
                    ref={viewerCanvasRef}
                    width={CANVAS_WIDTH}
                    height={CANVAS_HEIGHT}
                    className="w-full h-full object-contain pointer-events-none"
                  />
                  {remoteStrokes.length === 0 && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-white/80 pointer-events-none">
                      <Pencil className="w-10 h-10 text-indigo-400 mb-2 animate-bounce" />
                      <p className="text-sm font-bold text-slate-500">{drawerName} กำลังเริ่มวาดภาพ...</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Guessing & Chat Box */}
          <div className="flex flex-col bg-white rounded-3xl shadow-xs border border-slate-100 p-4 h-[420px]">
            <h4 className="font-black text-slate-800 text-sm mb-3 flex items-center gap-2">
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
                  className={`p-2.5 rounded-xl text-xs sm:text-sm ${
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

            {/* Guess Input Form */}
            {!isDrawer ? (
              <form onSubmit={handleGuessSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={guessInput}
                  onChange={(e) => setGuessInput(e.target.value)}
                  placeholder="พิมพ์ทายคำศัพท์ที่นี่..."
                  className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:border-indigo-500 outline-hidden font-medium"
                />
                <Button type="submit" size="sm" disabled={!guessInput.trim()} className="rounded-xl px-4 cursor-pointer">
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            ) : (
              <p className="text-xs text-indigo-600 font-bold text-center py-2.5 bg-indigo-50 rounded-xl border border-indigo-100">
                คุณกำลังวาดรูป รอเพื่อนทายคำตอบ 🎨
              </p>
            )}
          </div>
        </div>
      )}

      {/* ─── Revealing / Winner Summary Phase ───────────────────── */}
      {isRevealing && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-xs text-center"
        >
          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3.5 py-1 rounded-full uppercase mb-2 inline-block border border-indigo-100">
            เฉลยคำศัพท์
          </span>
          <h3 className="text-3xl sm:text-4xl font-black text-indigo-600 my-4">{secretWord}</h3>

          <div className="max-w-md mx-auto my-6 space-y-2">
            <h4 className="font-black text-slate-700 text-sm mb-3">คะแนนของผู้เล่น:</h4>
            {playerIds.map((pId) => {
              const p = room.players[pId];
              return (
                <div key={pId} className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="flex items-center gap-3">
                    <Avatar name={p?.name || 'Player'} size="sm" />
                    <span className="font-bold text-slate-800 text-sm">{p?.name}</span>
                  </div>
                  <span className="font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-xl text-sm border border-indigo-100">
                    {room.scores[pId] || 0} แต้ม
                  </span>
                </div>
              );
            })}
          </div>

          {isHost ? (
            <Button
              size="lg"
              className="w-full py-5 sm:py-6 text-base sm:text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg rounded-2xl cursor-pointer disabled:opacity-60"
              onClick={startNewRound}
              disabled={isTransitioning}
            >
              {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : (room.currentRound >= maxRounds ? 'ดูสรุปผลผู้ชนะ 🏆' : 'รอบถัดไป ➔')}
            </Button>
          ) : (
            <p className="text-xs sm:text-sm text-slate-400 text-center font-medium py-3">⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...</p>
          )}
        </motion.div>
      )}
    </div>
  );
}
