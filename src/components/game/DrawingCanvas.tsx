import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '../ui/Button';
import { sound } from '../../utils/sound';
import {
  Pencil,
  Paintbrush,
  Minus,
  Square,
  Circle,
  Eraser,
  Undo2,
  Redo2,
  Trash2,
  Pipette,
  Check,
} from 'lucide-react';

export type DrawingTool = 'brush' | 'pencil' | 'line' | 'rectangle' | 'circle' | 'eraser';

export interface DrawingCanvasProps {
  width?: number;
  height?: number;
  readOnly?: boolean;
  initialDataUrl?: string;
  onStrokeEnd?: (dataUrl: string) => void;
  className?: string;
}

const DEFAULT_PALETTE = [
  '#0f172a', // Black / Slate 900
  '#64748b', // Slate 500
  '#ffffff', // White
  '#ef4444', // Red
  '#f97316', // Orange
  '#f59e0b', // Amber / Yellow
  '#84cc16', // Lime
  '#10b981', // Emerald / Green
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#1e3a8a', // Navy
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#78350f', // Brown
];

const BRUSH_SIZES = [
  { label: 'S', size: 3 },
  { label: 'M', size: 6 },
  { label: 'L', size: 12 },
  { label: 'XL', size: 24 },
];

interface Point {
  x: number;
  y: number;
}

export function DrawingCanvas({
  width = 600,
  height = 450,
  readOnly = false,
  initialDataUrl,
  onStrokeEnd,
  className = '',
}: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  // Tools & Styling
  const [currentTool, setCurrentTool] = useState<DrawingTool>('brush');
  const [currentColor, setCurrentColor] = useState<string>(DEFAULT_PALETTE[0]);
  const [currentSize, setCurrentSize] = useState<number>(6);

  // Interaction State
  const [isDrawing, setIsDrawing] = useState(false);
  const startPointRef = useRef<Point | null>(null);

  // History State (Undo / Redo snapshots)
  const [history, setHistory] = useState<ImageData[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Initialize Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    if (initialDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const initialSnap = ctx.getImageData(0, 0, width, height);
        setHistory([initialSnap]);
        setHistoryIndex(0);
      };
      img.src = initialDataUrl;
    } else {
      ctx.clearRect(0, 0, width, height);
      const blankSnap = ctx.getImageData(0, 0, width, height);
      setHistory([blankSnap]);
      setHistoryIndex(0);
    }
  }, [width, height, initialDataUrl]);

  // Save Canvas State to History
  const pushHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setHistory((prev) => {
      const newHistory = prev.slice(0, historyIndex + 1);
      // Cap history at 25 steps to prevent memory bloat
      if (newHistory.length > 25) newHistory.shift();
      return [...newHistory, snap];
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 25));

    if (onStrokeEnd) {
      onStrokeEnd(canvas.toDataURL());
    }
  }, [historyIndex, onStrokeEnd]);

  // Undo Handler
  const handleUndo = useCallback(() => {
    if (historyIndex <= 0 || readOnly) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const targetIdx = historyIndex - 1;
    const targetSnap = history[targetIdx];
    if (targetSnap) {
      ctx.putImageData(targetSnap, 0, 0);
      setHistoryIndex(targetIdx);
      sound.playClick();
      if (onStrokeEnd) onStrokeEnd(canvas.toDataURL());
    }
  }, [history, historyIndex, readOnly, onStrokeEnd]);

  // Redo Handler
  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1 || readOnly) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const targetIdx = historyIndex + 1;
    const targetSnap = history[targetIdx];
    if (targetSnap) {
      ctx.putImageData(targetSnap, 0, 0);
      setHistoryIndex(targetIdx);
      sound.playClick();
      if (onStrokeEnd) onStrokeEnd(canvas.toDataURL());
    }
  }, [history, historyIndex, readOnly, onStrokeEnd]);

  // Clear Canvas
  const handleClear = useCallback(() => {
    if (readOnly) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pushHistory();
    sound.playClick();
  }, [readOnly, pushHistory]);

  // Coordinate Calculation
  const getCoordinates = (e: React.MouseEvent | React.TouchEvent): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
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

  // Pointer Down
  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (readOnly) return;
    const pt = getCoordinates(e);
    setIsDrawing(true);
    startPointRef.current = pt;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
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

  // Pointer Move
  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || readOnly || !startPointRef.current) return;
    const currentPt = getCoordinates(e);
    const canvas = canvasRef.current;
    const previewCanvas = previewCanvasRef.current;
    if (!canvas || !previewCanvas) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const pCtx = previewCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx || !pCtx) return;

    if (currentTool === 'brush' || currentTool === 'pencil' || currentTool === 'eraser') {
      ctx.lineTo(currentPt.x, currentPt.y);
      ctx.stroke();
    } else {
      // Shape Preview on Overlay Canvas
      pCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      pCtx.strokeStyle = currentColor;
      pCtx.lineWidth = currentSize;
      pCtx.lineCap = 'round';
      pCtx.lineJoin = 'round';

      const start = startPointRef.current;
      if (currentTool === 'line') {
        pCtx.beginPath();
        pCtx.moveTo(start.x, start.y);
        pCtx.lineTo(currentPt.x, currentPt.y);
        pCtx.stroke();
      } else if (currentTool === 'rectangle') {
        const x = Math.min(start.x, currentPt.x);
        const y = Math.min(start.y, currentPt.y);
        const w = Math.abs(currentPt.x - start.x);
        const h = Math.abs(currentPt.y - start.y);
        pCtx.strokeRect(x, y, w, h);
      } else if (currentTool === 'circle') {
        const radiusX = Math.abs(currentPt.x - start.x) / 2;
        const radiusY = Math.abs(currentPt.y - start.y) / 2;
        const centerX = Math.min(start.x, currentPt.x) + radiusX;
        const centerY = Math.min(start.y, currentPt.y) + radiusY;
        pCtx.beginPath();
        pCtx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
        pCtx.stroke();
      }
    }
  };

  // Pointer Up / End
  const handleEnd = () => {
    if (!isDrawing || readOnly) return;
    setIsDrawing(false);

    const canvas = canvasRef.current;
    const previewCanvas = previewCanvasRef.current;
    if (!canvas || !previewCanvas) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const pCtx = previewCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx || !pCtx) return;

    // Commit preview shapes to main canvas
    if (currentTool === 'line' || currentTool === 'rectangle' || currentTool === 'circle') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(previewCanvas, 0, 0);
      pCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    }

    startPointRef.current = null;
    pushHistory();
  };

  return (
    <div className={`flex flex-col gap-3 w-full max-w-xl mx-auto select-none ${className}`}>
      {/* ─── TOOLBAR & PALETTE (HIDDEN IF READONLY) ───────────── */}
      {!readOnly && (
        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          {/* Top Row: Tools & History Actions */}
          <div className="flex items-center justify-between gap-1 flex-wrap">
            {/* Tool Selection */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                title="พู่กัน (Brush)"
                onClick={() => { setCurrentTool('brush'); sound.playClick(); }}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  currentTool === 'brush' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Paintbrush className="w-4 h-4" />
              </button>

              <button
                type="button"
                title="ดินสอ (Pencil)"
                onClick={() => { setCurrentTool('pencil'); sound.playClick(); }}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  currentTool === 'pencil' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Pencil className="w-4 h-4" />
              </button>

              <button
                type="button"
                title="เส้นตรง (Line)"
                onClick={() => { setCurrentTool('line'); sound.playClick(); }}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  currentTool === 'line' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Minus className="w-4 h-4" />
              </button>

              <button
                type="button"
                title="สี่เหลี่ยม (Rectangle)"
                onClick={() => { setCurrentTool('rectangle'); sound.playClick(); }}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  currentTool === 'rectangle' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Square className="w-4 h-4" />
              </button>

              <button
                type="button"
                title="วงกลม (Circle)"
                onClick={() => { setCurrentTool('circle'); sound.playClick(); }}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  currentTool === 'circle' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Circle className="w-4 h-4" />
              </button>

              <button
                type="button"
                title="ยางลบ (Eraser)"
                onClick={() => { setCurrentTool('eraser'); sound.playClick(); }}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  currentTool === 'eraser' ? 'bg-white text-rose-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eraser className="w-4 h-4" />
              </button>
            </div>

            {/* Brush Size Selector with Visual Dot */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
              {BRUSH_SIZES.map((b) => (
                <button
                  key={b.size}
                  type="button"
                  title={`ขนาด ${b.label}`}
                  onClick={() => { setCurrentSize(b.size); sound.playClick(); }}
                  className={`px-2 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                    currentSize === b.size ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span
                    className="rounded-full bg-current"
                    style={{ width: `${Math.max(4, b.size / 2)}px`, height: `${Math.max(4, b.size / 2)}px` }}
                  />
                  <span>{b.label}</span>
                </button>
              ))}
            </div>

            {/* History Controls (Undo, Redo, Clear) */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                title="ย้อนกลับ (Undo)"
                disabled={historyIndex <= 0}
                onClick={handleUndo}
                className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Undo2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                title="ทำซ้ำ (Redo)"
                disabled={historyIndex >= history.length - 1}
                onClick={handleRedo}
                className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Redo2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                title="ล้างกระดาน (Clear)"
                onClick={handleClear}
                className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom Row: Color Swatches + Custom Color Picker */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            {DEFAULT_PALETTE.map((hex) => (
              <button
                key={hex}
                type="button"
                title={hex}
                onClick={() => {
                  setCurrentColor(hex);
                  if (currentTool === 'eraser') setCurrentTool('brush');
                  sound.playClick();
                }}
                style={{ backgroundColor: hex }}
                className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer shrink-0 flex items-center justify-center ${
                  currentColor === hex && currentTool !== 'eraser'
                    ? 'scale-125 border-indigo-600 shadow-md'
                    : 'border-slate-300'
                }`}
              >
                {currentColor === hex && currentTool !== 'eraser' && (
                  <Check className={`w-3 h-3 ${hex === '#ffffff' || hex === '#f59e0b' || hex === '#84cc16' ? 'text-slate-900' : 'text-white'}`} />
                )}
              </button>
            ))}

            {/* Custom Color Input */}
            <label
              title="เลือกสีเอง (Custom Color)"
              className="relative w-6 h-6 rounded-full border-2 border-slate-300 cursor-pointer overflow-hidden shrink-0 flex items-center justify-center bg-gradient-to-tr from-amber-400 via-rose-500 to-indigo-600"
            >
              <input
                type="color"
                value={currentColor}
                onChange={(e) => {
                  setCurrentColor(e.target.value);
                  if (currentTool === 'eraser') setCurrentTool('brush');
                }}
                className="opacity-0 absolute inset-0 cursor-pointer w-full h-full"
              />
            </label>
          </div>
        </div>
      )}

      {/* ─── CANVAS DRAWING SURFACE ─────────────────────────── */}
      <div className="relative w-full aspect-4/3 bg-white rounded-3xl border-2 border-slate-200 shadow-inner overflow-hidden touch-none">
        {/* Main Canvas */}
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          onMouseDown={handleStart}
          onMouseMove={handleMove}
          onMouseUp={handleEnd}
          onMouseLeave={handleEnd}
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={handleEnd}
          className={`w-full h-full ${readOnly ? 'cursor-default' : 'cursor-crosshair'}`}
        />

        {/* Live Shape Preview Overlay */}
        <canvas
          ref={previewCanvasRef}
          width={width}
          height={height}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
      </div>
    </div>
  );
}
