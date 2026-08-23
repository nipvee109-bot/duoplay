import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import {
  Palette,
  Eye,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
  Trophy,
  Shuffle,
  RefreshCw,
  Send,
  Pencil,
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
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';

export interface SketchPoint {
  x: number;
  y: number;
}

export interface SketchStroke {
  id: string;
  tool: 'brush' | 'pencil' | 'line' | 'rectangle' | 'circle' | 'eraser';
  color: string;
  size: number;
  points: SketchPoint[];
}

export interface SketchChainNode {
  id: string;
  round: number;
  step: number;
  type: 'draw' | 'guess';
  playerId: string;
  playerName: string;
  text?: string;
  strokes?: SketchStroke[];
  timestamp: number;
}

export interface SketchAndGuessSyncData {
  round: number;
  currentStep: number;
  isRevealed: boolean;
  revision: number;
  updatedAt: number;
  nodes: Record<string, SketchChainNode>;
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

function renderStrokesToContext(ctx: CanvasRenderingContext2D, strokes: SketchStroke[], width: number, height: number) {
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

function SketchPreviewCanvas({
  strokes,
  width = CANVAS_WIDTH,
  height = CANVAS_HEIGHT,
  className = '',
}: {
  strokes: SketchStroke[];
  width?: number;
  height?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (ctx) {
      renderStrokesToContext(ctx, strokes || [], width, height);
    }
  }, [strokes, width, height]);

  return <canvas ref={canvasRef} width={width} height={height} className={className} />;
}

export function SketchAndGuess() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Drawing Tools State
  const [currentTool, setCurrentTool] = useState<'brush' | 'pencil' | 'line' | 'rectangle' | 'circle' | 'eraser'>('brush');
  const [currentColor, setCurrentColor] = useState<string>(COLORS[0]);
  const [currentSize, setCurrentSize] = useState<number>(6);

  // Local Drawing Active State
  const [isDrawing, setIsDrawing] = useState(false);
  const localStrokesRef = useRef<SketchStroke[]>([]);
  const currentStrokeRef = useRef<SketchStroke | null>(null);

  // Synchronized Chain State
  const [guessInput, setGuessInput] = useState('');
  const [chainNodesMap, setChainNodesMap] = useState<Record<string, SketchChainNode>>({});
  const [currentStep, setCurrentStep] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [isRevealed, setIsRevealed] = useState(false);
  const revisionRef = useRef<number>(0);

  const maxRounds = getSafeMaxRounds(room, 3);
  const playerIds = Object.keys(room?.players || {});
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

  // Number of steps in telephone chain
  const totalChainSteps = Math.max(3, playerIds.length);
  const activePlayerIndex = currentStep % Math.max(1, playerIds.length);
  const activePlayerId = playerIds[activePlayerIndex] || playerId || '';
  const isActivePlayer = Boolean(playerId && playerId === activePlayerId);
  const activePlayerName = (activePlayerId && room?.players[activePlayerId]) ? room.players[activePlayerId].name : 'ผู้เล่น';

  // Step type: Even steps (0, 2, 4) = Draw, Odd steps (1, 3, 5) = Guess
  const currentStepType: 'draw' | 'guess' = currentStep % 2 === 0 ? 'draw' : 'guess';

  // Convert chain map to ordered array
  const chainNodes = Object.values(chainNodesMap).sort((a, b) => a.step - b.step);
  const prevNode = chainNodes.find((n) => n.step === currentStep - 1);

  // ─── 1. Forensic Audit Logging ──────────────────────────────────────
  useEffect(() => {
    console.log(`[SKETCH_AUDIT]
roomId=${room?.roomId || 'none'}
playerId=${playerId}
currentRound=${room?.currentRound || 1}
currentTurn=${currentStep}
chainNodeCount=${chainNodes.length}`);

    console.log(`[SKETCH_CURRENT_STATE]
stateOwner=gameSpecificState/sketchAndGuess
storage=Firebase RTDB + Local State
firebaseSync=true`);
  }, [room?.roomId, room?.currentRound, currentStep, chainNodes.length, playerId]);

  // ─── 2. Realtime Listener from Firebase ─────────────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const syncPath = `rooms/${room.roomId}/gameSpecificState/sketchAndGuess`;
    const drawRef = fb.ref(fb.db, syncPath);
    let lastReceivedRevision = 0;

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val: SketchAndGuessSyncData = snapshot.val();
        if (val) {
          if (val.revision >= lastReceivedRevision) {
            lastReceivedRevision = val.revision;
            revisionRef.current = val.revision;
            setCurrentStep(val.currentStep || 0);
            setIsRevealed(Boolean(val.isRevealed));
            const nodes = val.nodes || {};
            setChainNodesMap(nodes);

            Object.values(nodes).forEach((n) => {
              console.log(`[SKETCH_NODE_RECEIVE]
nodeId=${n.id}
playerId=${n.playerId}
round=${n.round}
index=${n.step}
type=${n.type}`);
            });
          }
        }
      } else {
        setChainNodesMap({});
        setCurrentStep(0);
        setIsRevealed(false);
      }
    };

    fb.onValue(drawRef, listener);
    return () => {
      try {
        fb.off(drawRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId]);

  // ─── 3. Round 1 Host Initialization ─────────────────────────────────
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const phrase = PHRASES[Math.floor(Math.random() * PHRASES.length)];
      nextRound(
        normalizeQuestion({
          id: `sg-${(room.currentRound || 0) + 1}`,
          text: phrase,
        })
      );
    }
  }, [room?.gamePhase, isHost]);

  // Reset chain on new round start
  useEffect(() => {
    if (isAnswering && room?.currentQuestion?.text) {
      localStrokesRef.current = [];
      currentStrokeRef.current = null;
      setGuessInput('');

      if (isHost) {
        const fb = getSharedFirebase();
        if (fb && room?.roomId) {
          const syncPath = `rooms/${room.roomId}/gameSpecificState/sketchAndGuess`;
          const initPayload: SketchAndGuessSyncData = {
            round: room.currentRound || 1,
            currentStep: 0,
            isRevealed: false,
            revision: (revisionRef.current || 0) + 1,
            updatedAt: Date.now(),
            nodes: {},
          };
          fb.set(fb.ref(fb.db, syncPath), cleanFirebasePayload(initPayload));
        }
      }
    }
  }, [room?.currentRound, isAnswering, isHost, room?.roomId]);

  // ─── 4. Step Countdown Timer ────────────────────────────────────────
  useEffect(() => {
    if (isAnswering && !isRevealed) {
      setTimeLeft(45);
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            if (isActivePlayer) {
              handleStepTimeout();
            }
            return 0;
          }
          if (prev <= 5) sound.playBeep(false);
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [currentStep, isAnswering, isRevealed, isActivePlayer]);

  const handleStepTimeout = () => {
    if (currentStepType === 'draw') {
      advanceChain(localStrokesRef.current, undefined);
    } else {
      advanceChain(undefined, guessInput || 'ดูไม่ออกเลย 😂');
    }
  };

  // ─── 5. Advance Chain & Firebase Commit ──────────────────────────────
  const advanceChain = async (strokes?: SketchStroke[], text?: string) => {
    if (!room?.roomId || !playerId) return;

    sound.playSuccess();
    const currentRoundNum = room.currentRound || 1;
    const nodeId = `node_r${currentRoundNum}_s${currentStep}_${activePlayerId}`;

    console.log(`[SKETCH_NODE_CREATE]
nodeId=${nodeId}
playerId=${activePlayerId}
round=${currentRoundNum}
index=${currentStep}
type=${currentStepType}`);

    const newNode: SketchChainNode = {
      id: nodeId,
      round: currentRoundNum,
      step: currentStep,
      type: currentStepType,
      playerId: activePlayerId,
      playerName: activePlayerName,
      text: text || undefined,
      strokes: strokes && strokes.length > 0 ? strokes : undefined,
      timestamp: Date.now(),
    };

    const nextStep = currentStep + 1;
    const isChainDone = nextStep >= totalChainSteps;

    const nextNodesMap = {
      ...chainNodesMap,
      [nodeId]: newNode,
    };

    revisionRef.current += 1;
    const newRevision = revisionRef.current;

    const syncPayload: SketchAndGuessSyncData = {
      round: currentRoundNum,
      currentStep: nextStep,
      isRevealed: isChainDone,
      revision: newRevision,
      updatedAt: Date.now(),
      nodes: nextNodesMap,
    };

    const syncPath = `rooms/${room.roomId}/gameSpecificState/sketchAndGuess`;
    console.log(`[SKETCH_NODE_WRITE]
path=${syncPath}
nodeId=${nodeId}`);

    try {
      const fb = getSharedFirebase();
      if (fb) {
        await fb.set(fb.ref(fb.db, syncPath), cleanFirebasePayload(syncPayload));
        console.log(`[SKETCH_NODE_WRITE_RESULT]
success=true
error=none`);
      }
    } catch (err: any) {
      console.warn(`[SKETCH_NODE_WRITE_RESULT]
success=false
error=${err?.message || String(err)}`);
    }

    localStrokesRef.current = [];
    currentStrokeRef.current = null;
    setGuessInput('');

    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }
    }

    if (isChainDone) {
      submitAnswer(`ส่งต่อคำทายเสร็จสมบูรณ์ (${totalChainSteps} ขั้นตอน)`);
      if (isHost) {
        revealAnswers();
      }
    }
  };

  // ─── 6. Drawing Canvas Mouse/Touch Handlers ─────────────────────────
  const getCoordinates = (e: React.MouseEvent | React.TouchEvent): SketchPoint => {
    const canvas = canvasRef.current;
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
    if (!isActivePlayer || currentStepType !== 'draw' || !canvasRef.current) return;
    if ('touches' in e) e.preventDefault();

    const pt = getCoordinates(e);
    setIsDrawing(true);

    const newStroke: SketchStroke = {
      id: `s_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      tool: currentTool,
      color: currentColor,
      size: currentSize,
      points: [pt],
    };
    currentStrokeRef.current = newStroke;

    const ctx = canvasRef.current.getContext('2d');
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
    if (!isDrawing || !isActivePlayer || currentStepType !== 'draw' || !currentStrokeRef.current || !canvasRef.current) return;
    if ('touches' in e) e.preventDefault();

    const pt = getCoordinates(e);
    currentStrokeRef.current.points.push(pt);

    const ctx = canvasRef.current.getContext('2d');
    const pCanvas = previewCanvasRef.current;
    if (!ctx || !pCanvas) return;
    const pCtx = pCanvas.getContext('2d');
    if (!pCtx) return;

    if (currentTool === 'brush' || currentTool === 'pencil' || currentTool === 'eraser') {
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else {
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
  };

  const handlePointerEnd = () => {
    if (!isDrawing || !currentStrokeRef.current || !canvasRef.current) return;
    setIsDrawing(false);

    const ctx = canvasRef.current.getContext('2d');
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
  };

  const handleUndo = () => {
    if (!isActivePlayer || localStrokesRef.current.length === 0) return;
    localStrokesRef.current.pop();
    sound.playClick();

    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        renderStrokesToContext(ctx, localStrokesRef.current, CANVAS_WIDTH, CANVAS_HEIGHT);
      }
    }
  };

  const handleClear = () => {
    if (!isActivePlayer) return;
    localStrokesRef.current = [];
    currentStrokeRef.current = null;
    sound.playClick();

    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }
    }
  };

  const handleSubmitGuess = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = guessInput.trim();
    if (!clean) return;
    advanceChain(undefined, clean);
  };

  if (!room || !playerId) return null;

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-3 sm:p-4 max-w-xl mx-auto w-full select-none">
      {/* ─── Header ────────────────────────────────────────────── */}
      <div className="w-full flex justify-between items-center bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-100 shadow-xs mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center font-black shadow-xs">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-black text-slate-800 text-sm">Sketch & Guess (กระซิบส่งต่อ)</h3>
            <p className="text-xs text-slate-500 font-medium">
              รอบที่ {room.currentRound || 1}/{maxRounds} • ขั้นที่ {Math.min(currentStep + 1, totalChainSteps)}/{totalChainSteps}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border font-black text-xs ${
              timeLeft <= 10
                ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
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
              className="w-full bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-xl space-y-4"
            >
              {/* Step 0 or Even: DRAWING PHASE */}
              {currentStepType === 'draw' ? (
                <div className="space-y-3">
                  <div className="bg-purple-50 p-3.5 rounded-2xl border border-purple-200 text-center">
                    <span className="text-[11px] font-black text-purple-700 uppercase tracking-wider">
                      {currentStep === 0 ? 'โจทย์ต้นฉบับที่คุณต้องวาด' : 'วาดตามคำทายของเพื่อน'}
                    </span>
                    <h2 className="text-lg sm:text-xl font-black text-purple-950 mt-1">
                      {currentStep === 0 ? originalPhrase : `"${prevNode?.text || ''}"`}
                    </h2>
                  </div>

                  {/* Canvas Toolbar */}
                  <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setCurrentTool('brush')}
                          className={`p-1.5 rounded-lg transition-all ${
                            currentTool === 'brush' ? 'bg-purple-100 text-purple-700' : 'text-slate-500'
                          }`}
                          title="พู่กัน"
                        >
                          <Paintbrush size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentTool('pencil')}
                          className={`p-1.5 rounded-lg transition-all ${
                            currentTool === 'pencil' ? 'bg-purple-100 text-purple-700' : 'text-slate-500'
                          }`}
                          title="ดินสอ"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentTool('line')}
                          className={`p-1.5 rounded-lg transition-all ${
                            currentTool === 'line' ? 'bg-purple-100 text-purple-700' : 'text-slate-500'
                          }`}
                          title="เส้นตรง"
                        >
                          <Minus size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentTool('rectangle')}
                          className={`p-1.5 rounded-lg transition-all ${
                            currentTool === 'rectangle' ? 'bg-purple-100 text-purple-700' : 'text-slate-500'
                          }`}
                          title="สี่เหลี่ยม"
                        >
                          <Square size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentTool('circle')}
                          className={`p-1.5 rounded-lg transition-all ${
                            currentTool === 'circle' ? 'bg-purple-100 text-purple-700' : 'text-slate-500'
                          }`}
                          title="วงกลม"
                        >
                          <Circle size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentTool('eraser')}
                          className={`p-1.5 rounded-lg transition-all ${
                            currentTool === 'eraser' ? 'bg-rose-100 text-rose-700' : 'text-slate-500'
                          }`}
                          title="ยางลบ"
                        >
                          <Eraser size={15} />
                        </button>
                      </div>

                      <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
                        {BRUSH_SIZES.map((b) => (
                          <button
                            key={b.label}
                            type="button"
                            onClick={() => setCurrentSize(b.size)}
                            className={`w-6 h-6 flex items-center justify-center rounded-lg text-xs font-bold ${
                              currentSize === b.size ? 'bg-purple-600 text-white' : 'text-slate-600'
                            }`}
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={handleUndo}
                          className="p-1.5 text-slate-500 hover:bg-white rounded-lg transition-colors cursor-pointer border border-transparent hover:border-slate-200"
                          title="ย้อนกลับ"
                        >
                          <Undo2 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={handleClear}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-rose-200"
                          title="ล้างทั้งหมด"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {currentTool !== 'eraser' && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-200/60">
                        {COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setCurrentColor(c)}
                            style={{ backgroundColor: c }}
                            className={`w-6 h-6 rounded-full border-2 transition-transform ${
                              currentColor === c ? 'scale-110 border-purple-500 ring-2 ring-purple-200' : 'border-slate-300 hover:scale-105'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Canvas Drawing Surface */}
                  <div className="relative w-full aspect-4/3 bg-white rounded-2xl border-2 border-slate-200 shadow-inner overflow-hidden touch-none">
                    <canvas
                      ref={canvasRef}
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

                  <Button
                    size="lg"
                    className="w-full py-5 font-black text-base bg-purple-600 hover:bg-purple-700 text-white rounded-2xl shadow-lg cursor-pointer flex items-center justify-center gap-2"
                    onClick={() => advanceChain(localStrokesRef.current, undefined)}
                  >
                    วาดเสร็จแล้ว ส่งต่อให้เพื่อนทาย ➔
                  </Button>
                </div>
              ) : (
                /* Odd Step: GUESSING PHASE */
                <div className="space-y-4">
                  <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200 text-center">
                    <span className="text-[11px] font-black text-amber-700 uppercase tracking-wider">
                      ภาพวาดจาก {prevNode?.playerName || 'เพื่อน'}
                    </span>
                    <p className="text-xs text-slate-500 mt-0.5">คุณคิดว่าเพื่อนวาดรูปอะไร? พิมพ์ทายคำสั้นๆ</p>
                  </div>

                  {/* Drawing preview from previous player */}
                  <div className="relative w-full aspect-4/3 bg-white rounded-2xl border-2 border-slate-200 shadow-inner overflow-hidden flex items-center justify-center p-2">
                    {prevNode?.strokes && prevNode.strokes.length > 0 ? (
                      <SketchPreviewCanvas strokes={prevNode.strokes} className="w-full h-full object-contain pointer-events-none" />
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
            /* Waiting for active player view */
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-xl text-center space-y-6 flex-1 flex flex-col justify-center items-center"
            >
              <div className="w-16 h-16 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mx-auto shadow-inner animate-pulse">
                <Palette className="w-8 h-8" />
              </div>

              <div>
                <span className="text-[11px] font-black bg-purple-100 text-purple-700 px-3 py-1 rounded-full uppercase tracking-wider">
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
                  <span>{Math.min(currentStep + 1, totalChainSteps)}/{totalChainSteps}</span>
                </div>
                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-purple-500 transition-all duration-300 rounded-full"
                    style={{ width: `${(Math.min(currentStep + 1, totalChainSteps) / totalChainSteps) * 100}%` }}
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
          className="w-full bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-xl space-y-5"
        >
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
              <Sparkles className="w-6 h-6" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-800">การแปลงร่างของภาพวาด! 🎨</h2>
            <p className="text-xs text-slate-500">ดูว่าคำต้นฉบับเพี้ยนไปขนาดไหนเมื่อส่งต่อกัน</p>
          </div>

          {/* Original Prompt */}
          <div className="bg-purple-100 p-3.5 rounded-2xl border border-purple-200 text-center">
            <span className="text-[11px] font-black text-purple-700 uppercase tracking-wider">โจทย์เริ่มต้น</span>
            <div className="text-base sm:text-lg font-black text-purple-950 mt-0.5">{originalPhrase}</div>
          </div>

          {/* Chronological Transformation Chain */}
          <div className="space-y-3.5 max-h-[380px] overflow-y-auto pr-1">
            {chainNodes.map((node, idx) => (
              <motion.div
                key={node.id || idx}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.12 }}
                className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                  <div className="flex items-center gap-2">
                    <Avatar name={node.playerName} size="sm" />
                    <span>
                      {node.playerName} ({node.type === 'draw' ? 'วาดภาพ' : 'ทายคำ'})
                    </span>
                  </div>
                  <span className="bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-black">
                    ขั้นที่ {idx + 1}
                  </span>
                </div>

                {node.type === 'draw' ? (
                  <div className="w-full aspect-16/10 bg-white rounded-xl border border-slate-200 p-1 flex items-center justify-center overflow-hidden">
                    {node.strokes && node.strokes.length > 0 ? (
                      <SketchPreviewCanvas strokes={node.strokes} className="w-full h-full object-contain pointer-events-none" />
                    ) : (
                      <div className="text-slate-400 text-xs font-bold">ไม่มีภาพวาด</div>
                    )}
                  </div>
                ) : (
                  <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-center font-black text-amber-900 text-sm sm:text-base">
                    "{node.text}"
                  </div>
                )}
              </motion.div>
            ))}
          </div>

          {isHost && (
            <Button
              size="lg"
              className="w-full font-black py-5 text-base bg-purple-600 hover:bg-purple-700 text-white rounded-2xl shadow-lg cursor-pointer disabled:opacity-60"
              onClick={safeNext}
              disabled={isTransitioning}
            >
              {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : (room.currentRound >= maxRounds ? 'ดูสรุปผลผู้ชนะ 🏆' : 'รอบถัดไป ➔')}
            </Button>
          )}
        </motion.div>
      )}
    </div>
  );
}
