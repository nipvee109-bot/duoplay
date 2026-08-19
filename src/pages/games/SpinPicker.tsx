import type { Player } from '../../types';
import React, { useState, useEffect } from 'react';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { sound } from '../../utils/sound';
import { Trophy, RefreshCw } from 'lucide-react';
import { getSafeMaxRounds, normalizeQuestion } from '../../games/utils/gameFlowUtils';

const COLORS = [
  '#4f46e5', // indigo-600
  '#ec4899', // pink-500
  '#f59e0b', // amber-500
  '#10b981', // emerald-500
  '#8b5cf6', // violet-500
  '#f97316', // orange-500
  '#06b6d4', // cyan-500
  '#eab308'  // yellow-500
];

export function SpinPicker() {
  const room = useRoomStore((state) => state.room);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);
  
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [winner, setWinner] = useState<string | null>(null);

  const maxRounds = getSafeMaxRounds(room, 5);

  // Sync rotation from room state if it exists
  useEffect(() => {
    if (room?.currentQuestion?.optionA) {
      const targetRotation = parseInt(room.currentQuestion.optionA, 10);
      const winnerName = room.currentQuestion.text;
      
      if (targetRotation !== rotation && !spinning) {
        setSpinning(true);
        setWinner(null);
        setRotation(targetRotation);
        sound.playReaction();
        
        setTimeout(() => {
          setSpinning(false);
          setWinner(winnerName);
          sound.playSuccess();
        }, 4000);
      }
    }
  }, [room?.currentRound, room?.currentQuestion?.optionA]);

  if (!room) return null;

  const players = (Object.values(room.players || {}) as Player[]).filter(Boolean);
  const playerCount = players.length;

  const handleSpin = () => {
    if (spinning || !isHost || playerCount === 0) return;
    
    // Calculate new spin
    const extraSpins = 4;
    const segmentAngle = 360 / playerCount;
    const winnerIndex = Math.floor(Math.random() * playerCount);
    const winningPlayer = players[winnerIndex];
    
    const currentRotMod = rotation % 360;
    const targetAngle = rotation + (360 - currentRotMod) + (extraSpins * 360) + (360 - (winnerIndex * segmentAngle)) - (segmentAngle / 2);
    
    // Award +1 score to winning segment
    if (winningPlayer) {
      const newScores = { ...(room.scores || {}) };
      newScores[winningPlayer.playerId] = (newScores[winningPlayer.playerId] || 0) + 1;
      updateScores(newScores);
    }

    nextRound(normalizeQuestion({
      id: `spin-${Date.now()}`,
      text: winningPlayer?.name || 'ผู้เล่น',
      category: 'random',
      optionA: targetAngle.toString()
    }));
  };

  const handleFinish = () => {
    sound.playClick();
    finishGame();
  };

  const createSVGSegments = () => {
    const segments = [];
    const angle = 360 / Math.max(1, playerCount);
    
    for (let i = 0; i < playerCount; i++) {
      const startAngle = i * angle;
      const endAngle = (i + 1) * angle;
      
      const x1 = 50 + 50 * Math.cos((Math.PI * (startAngle - 90)) / 180);
      const y1 = 50 + 50 * Math.sin((Math.PI * (startAngle - 90)) / 180);
      const x2 = 50 + 50 * Math.cos((Math.PI * (endAngle - 90)) / 180);
      const y2 = 50 + 50 * Math.sin((Math.PI * (endAngle - 90)) / 180);
      
      const largeArcFlag = angle > 180 ? 1 : 0;
      
      const pathData = `
        M 50 50
        L ${x1} ${y1}
        A 50 50 0 ${largeArcFlag} 1 ${x2} ${y2}
        Z
      `;
      
      const textAngle = startAngle + angle / 2;
      const textX = 50 + 35 * Math.cos((Math.PI * (textAngle - 90)) / 180);
      const textY = 50 + 35 * Math.sin((Math.PI * (textAngle - 90)) / 180);
      
      segments.push(
        <g key={`segment-${i}`}>
          <path d={pathData} fill={COLORS[i % COLORS.length]} />
          <text
            x={textX}
            y={textY}
            fill="white"
            fontSize="4"
            fontWeight="bold"
            textAnchor="middle"
            alignmentBaseline="middle"
            transform={`rotate(${textAngle}, ${textX}, ${textY})`}
          >
            {players[i].name}
          </text>
        </g>
      );
    }
    
    if (playerCount === 1) {
      return (
        <g>
          <circle cx="50" cy="50" r="50" fill={COLORS[0]} />
          <text x="50" y="50" fill="white" fontSize="6" fontWeight="bold" textAnchor="middle" alignmentBaseline="middle">
            {players[0].name}
          </text>
        </g>
      );
    }
    
    return segments;
  };

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-lg mx-auto w-full relative">
      <div className="w-full text-center mb-6">
        <h2 className="text-2xl font-black text-slate-800">วงล้อสุ่มผู้โชคดี (Spin Picker)</h2>
        <p className="text-xs text-slate-500 font-medium">รอบที่ {room.currentRound || 1} / {maxRounds}</p>
      </div>

      <div className="relative w-full aspect-square max-w-[300px] mx-auto mt-2 mb-8">
        {/* Pointer */}
        <div className="absolute top-[-15px] left-1/2 transform -translate-x-1/2 z-10 w-0 h-0 border-l-[15px] border-r-[15px] border-t-[25px] border-l-transparent border-r-transparent border-t-slate-800" />
        
        {/* Wheel */}
        <div 
          className="w-full h-full rounded-full border-4 border-slate-800 shadow-xl overflow-hidden bg-white"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? 'transform 4s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none'
          }}
        >
          <svg viewBox="0 0 100 100" className="w-full h-full">
            {createSVGSegments()}
            <circle cx="50" cy="50" r="10" fill="white" stroke="#1e293b" strokeWidth="2" />
          </svg>
        </div>
      </div>

      <div className="min-h-16 w-full flex flex-col items-center justify-center mb-4">
        {!spinning && winner ? (
          <div className="text-center animate-bounce">
            <p className="text-xs text-slate-500 font-bold mb-0.5">ผู้ที่ได้รับเลือกคือ</p>
            <h3 className="text-3xl font-black text-indigo-600 px-6 py-2 bg-indigo-50 rounded-2xl border-2 border-indigo-100">
              {winner} 🎉
            </h3>
          </div>
        ) : (
          spinning && <p className="text-lg font-black text-indigo-600 animate-pulse">กำลังหมุนวงล้อ...</p>
        )}
      </div>

      <div className="w-full space-y-3">
        {isHost ? (
          <Button 
            size="lg" 
            className="w-full py-5 text-base font-black shadow-lg bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl"
            onClick={handleSpin}
            disabled={spinning || playerCount === 0}
          >
            {winner ? 'หมุนอีกครั้ง 🎲' : 'กดหมุนวงล้อเลย! 🎲'}
          </Button>
        ) : (
          <p className="text-center text-xs text-slate-400">รอหัวหน้าห้องกดหมุนวงล้อ...</p>
        )}

        <Button
          variant="outline"
          size="lg"
          className="w-full py-4 text-xs font-bold border-slate-200 text-slate-700 rounded-2xl hover:bg-slate-50"
          onClick={handleFinish}
        >
          <Trophy className="w-4 h-4 mr-1.5 text-amber-500" /> จบเกมและดูผลลัพธ์ 🏆
        </Button>
      </div>
    </div>
  );
}
