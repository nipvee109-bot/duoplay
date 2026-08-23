import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoomStore } from '../../store/roomStore';
import { sound } from '../../utils/sound';
import {
  generateSignalHuntRound,
  FullRoundState,
} from '../../games/signalhunt/signalHuntEngine';
import { Trophy, Timer, RefreshCw, Radio, Lock, Eye, CheckCircle2, AlertTriangle, Users, MessageSquare } from 'lucide-react';

export const SignalHunt: React.FC = () => {
  const navigate = useNavigate();
  const { room, playerId } = useRoomStore();

  const [roundNumber, setRoundNumber] = useState(1);
  const [phase, setPhase] = useState<'countdown' | 'signal' | 'discussion' | 'vote' | 'reveal' | 'result'>('countdown');
  const [countdown, setCountdown] = useState(3);
  const [timeRemaining, setTimeRemaining] = useState(8);

  const [fullRoundState, setFullRoundState] = useState<FullRoundState | null>(null);
  const [selectedVote, setSelectedVote] = useState<string | null>(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [playerScore, setPlayerScore] = useState(0);
  const [claimToast, setClaimToast] = useState<string | null>(null);

  const currentPid = playerId || 'player_me';
  const playerList = room?.players ? Object.keys(room.players) : [currentPid, 'player_2', 'player_3', 'player_4'];

  const startRound = (rNum: number) => {
    const seed = room?.roomId || `sh_seed_${Date.now()}`;
    const roundData = generateSignalHuntRound(seed, rNum, playerList);
    setFullRoundState(roundData);
    setSelectedVote(null);
    setHasVoted(false);
    setClaimToast(null);

    setPhase('countdown');
    setCountdown(3);
  };

  useEffect(() => {
    startRound(1);
  }, [room?.roomId]);

  // Countdown timer
  useEffect(() => {
    if (phase !== 'countdown') return;

    sound.playClick();
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setPhase('signal');
          setTimeRemaining(8);
          sound.playSuccess();
          return 0;
        }
        sound.playClick();
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  // Phase transition loop (Signal -> Discussion -> Vote -> Reveal)
  useEffect(() => {
    if (phase === 'countdown' || phase === 'result') return;

    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          if (phase === 'signal') {
            setPhase('discussion');
            sound.playClick();
            return fullRoundState?.publicState.discussionDurationSec || 35;
          } else if (phase === 'discussion') {
            setPhase('vote');
            sound.playClick();
            return fullRoundState?.publicState.voteDurationSec || 10;
          } else if (phase === 'vote') {
            setPhase('reveal');
            sound.playSuccess();
            // Score evaluation
            const isNoise = fullRoundState?.noiseReceiverId;
            if (selectedVote === isNoise) {
              setPlayerScore((s) => s + 100);
            }
            return fullRoundState?.publicState.revealDurationSec || 6;
          } else if (phase === 'reveal') {
            setPhase('result');
            sound.playSuccess();
            return 0;
          }
        }
        if (prev <= 5 && (phase === 'vote' || phase === 'discussion')) {
          sound.playClick();
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [phase, fullRoundState, selectedVote]);

  const myPrivateClue = fullRoundState?.privateAssignments[currentPid]?.clueText || 'กำลังรับสัญญาณ...';

  const handleVote = (targetPid: string) => {
    if (hasVoted || phase !== 'vote') return;
    setSelectedVote(targetPid);
    setHasVoted(true);
    sound.playClick();
    setClaimToast(`โหวตผู้เล่น ${targetPid} เรียบร้อย! 🗳️`);
    setTimeout(() => setClaimToast(null), 1500);
  };

  return (
    <div className="flex flex-col items-center justify-between w-full h-full min-h-screen bg-slate-950 text-white p-4 select-none">
      {/* Top HUD */}
      <div className="flex items-center justify-between w-full max-w-lg bg-slate-900/90 backdrop-blur border border-slate-800 rounded-2xl px-5 py-3 shadow-xl">
        <div className="flex items-center gap-2 font-bold text-sm text-slate-300">
          <Radio className="w-5 h-5 text-indigo-400 animate-pulse" />
          <span>รอบที่ {roundNumber}</span>
        </div>

        {/* Phase Indicator */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-black uppercase text-indigo-300">
          <span>
            {phase === 'signal'
              ? '📡 รับสัญญาณลับ'
              : phase === 'discussion'
              ? '🗣️ พูดคุยจับพิรุธ'
              : phase === 'vote'
              ? '🗳️ ลงคะแนนโหวต'
              : phase === 'reveal'
              ? '🔍 เฉลยความจริง'
              : '🏆 สรุปผล'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 font-mono font-bold text-amber-400 bg-amber-500/10 px-3 py-1 rounded-lg border border-amber-500/20">
          <Timer className="w-4 h-4" />
          <span>{timeRemaining}s</span>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="relative w-full max-w-lg flex flex-col items-center justify-center my-auto p-4 bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl">
        {/* Toast */}
        {claimToast && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-2xl bg-indigo-600 text-white font-black text-xs shadow-2xl animate-bounce backdrop-blur-md">
            <span>{claimToast}</span>
          </div>
        )}

        {/* Countdown Phase */}
        {phase === 'countdown' && (
          <div className="flex flex-col items-center justify-center p-8 text-center">
            <span className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-indigo-400 to-cyan-400 animate-bounce">
              {countdown > 0 ? countdown : 'START!'}
            </span>
            <p className="text-sm font-semibold text-slate-400 mt-4">เตรียมรับสัญญาณลับเฉพาะตัว...</p>
          </div>
        )}

        {/* Signal Phase: Private Clue Card */}
        {phase === 'signal' && fullRoundState && (
          <div className="w-full flex flex-col items-center p-6 text-center animate-fade-in">
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 mb-3 shadow-inner">
              <Lock className="w-7 h-7" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-1">
              คำใบ้ลับเฉพาะคุณ 🔐 (ห้ามให้คนอื่นเห็น)
            </span>
            <div className="w-full p-4 rounded-2xl bg-slate-950 border border-indigo-500/30 text-white font-bold text-base my-3 shadow-xl">
              "{myPrivateClue}"
            </div>
            <p className="text-xs text-slate-400">จดจำข้อมูลนี้ไว้ เพื่อนำไปวิเคราะห์ในห้องพูดคุย</p>
          </div>
        )}

        {/* Discussion Phase */}
        {phase === 'discussion' && fullRoundState && (
          <div className="w-full flex flex-col p-4 animate-fade-in">
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 mb-4">
              <span className="text-xs font-bold text-slate-400">คำถามประจำรอบ:</span>
              <h3 className="text-base font-black text-white mt-1">{fullRoundState.publicState.question}</h3>
              <p className="text-xs text-indigo-300 mt-2 font-medium">💡 ข้อมูลสาธารณะ: {fullRoundState.publicState.publicClue}</p>
            </div>

            <span className="text-xs font-bold text-slate-400 mb-2">คำใบ้ลับของคุณ:</span>
            <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-500/20 text-indigo-200 text-xs font-semibold mb-4">
              "{myPrivateClue}"
            </div>

            <p className="text-xs text-slate-400 text-center">
              💬 สอบถามเพื่อนในกลุ่ม เปรียบเทียบข้อมูลเพื่อหาคนที่ได้รับสัญญาณรบกวน (Noise Clue)
            </p>
          </div>
        )}

        {/* Voting Phase */}
        {phase === 'vote' && (
          <div className="w-full flex flex-col p-4 animate-fade-in">
            <h3 className="text-sm font-black text-white text-center mb-1">ใครคือคนที่ได้รับข้อมูลหลอก (Noise)?</h3>
            <p className="text-xs text-slate-400 text-center mb-4">เลือกผู้เล่นที่คุณคิดว่าส่งข้อมูลผิดสังเกต</p>

            <div className="grid grid-cols-2 gap-3 w-full">
              {playerList.map((pid) => (
                <button
                  key={pid}
                  onClick={() => handleVote(pid)}
                  disabled={hasVoted}
                  className={`p-3 rounded-xl font-bold text-xs border transition-all cursor-pointer flex items-center justify-between ${
                    selectedVote === pid
                      ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg scale-98'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span>{pid === currentPid ? 'ตัวคุณเอง 👤' : `ผู้เล่น ${pid}`}</span>
                  {selectedVote === pid && <CheckCircle2 className="w-4 h-4 text-white" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Reveal Phase */}
        {phase === 'reveal' && fullRoundState && (
          <div className="w-full flex flex-col items-center p-6 text-center animate-fade-in">
            <Eye className="w-12 h-12 text-amber-400 mb-2 animate-bounce" />
            <span className="text-xs font-bold text-slate-400 uppercase">สัญญาณจริง (True Signal)</span>
            <h2 className="text-2xl font-black text-amber-400 my-1">{fullRoundState.trueSignal}</h2>

            <div className="w-full p-4 rounded-2xl bg-slate-950 border border-slate-800 my-4 text-left">
              <div className="text-xs font-bold text-red-400 mb-1">ผู้ได้รับสัญญาณรบกวน (Noise Receiver):</div>
              <div className="text-sm font-black text-white mb-2">
                ผู้เล่น {fullRoundState.noiseReceiverId} (ได้รับคำใบ้: "{fullRoundState.privateAssignments[fullRoundState.noiseReceiverId]?.clueText}")
              </div>

              <div className="text-xs text-slate-400 border-t border-slate-800 pt-2">
                {selectedVote === fullRoundState.noiseReceiverId ? (
                  <span className="text-emerald-400 font-bold">✓ คุณโหวตถูกต้อง! (+100 XP)</span>
                ) : (
                  <span className="text-slate-400">คุณโหวตผู้เล่น {selectedVote || 'ไม่ระบุ'}</span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Result Phase */}
        {phase === 'result' && (
          <div className="w-full flex flex-col items-center p-6 text-center animate-fade-in">
            <Trophy className="w-16 h-16 text-amber-400 mb-2 animate-bounce" />
            <h2 className="text-2xl font-black text-white">จบเกม Signal Hunt</h2>
            <div className="text-3xl font-mono font-black text-amber-400 my-2">{playerScore} XP</div>

            <div className="flex gap-3 w-full max-w-xs mt-4">
              <button
                onClick={() => {
                  setRoundNumber((r) => r + 1);
                  startRound(roundNumber + 1);
                }}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 rounded-xl font-bold text-sm shadow-lg active:scale-95 transition-all cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                รอบถัดไป
              </button>
              <button
                onClick={() => navigate('/games')}
                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl font-bold text-sm text-slate-300 border border-slate-700 active:scale-95 transition-all cursor-pointer"
              >
                หน้าหลัก
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
