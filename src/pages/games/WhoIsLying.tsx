import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { hapticService } from '../../services/hapticService';
import { Eye, EyeOff, Search, Clock, ShieldAlert, CheckCircle2, User, Trophy, Vote } from 'lucide-react';
import { getSafeMaxRounds, buildSafeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import { hashSeed } from '../../services/contentPoolService';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

type PhaseState = 'role_reveal' | 'discussion' | 'voting' | 'revealed';

export function WhoIsLying() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [phase, setPhase] = useState<PhaseState>('role_reveal');
  const [showSecretWord, setShowSecretWord] = useState(false);
  const [discussionTime, setDiscussionTime] = useState(30);
  const [selectedVote, setSelectedVote] = useState<string | null>(null);

  const hostInitRef = useRef(false);
  const scoreCalculatedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const maxRounds = getSafeMaxRounds(room, 10);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);

  const { handleNextRound, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('who-is-lying', room?.roomId, room?.gameSessionId);
      const q = getNextSessionContent('who-is-lying', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
      return buildSafeQuestion(q);
    },
  });

  // Host auto-init round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('who-is-lying', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('who-is-lying', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      nextRound(buildSafeQuestion(q));
    }
  }, [room?.gamePhase, isHost]);

  // Reset round states
  useEffect(() => {
    setPhase('role_reveal');
    setShowSecretWord(false);
    setSelectedVote(null);
    setDiscussionTime(30);
    scoreCalculatedRef.current = false;
    if (timerRef.current) clearInterval(timerRef.current);
  }, [room?.currentRound]);

  // Discussion countdown timer
  useEffect(() => {
    if (phase === 'discussion') {
      timerRef.current = setInterval(() => {
        setDiscussionTime((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setPhase('voting');
            sound.playClick();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
  }, [phase]);

  // Calculate roles deterministically per player
  const playerList = Object.keys(room?.players || {});
  const seedString = `${room?.gameSessionSeed || room?.roomId}_wil_r${room?.currentRound || 1}`;
  const liarIndex = (hashSeed(seedString) >>> 0) % Math.max(1, playerList.length);
  const liarPlayerId = playerList[liarIndex] || playerList[0];
  const isLiar = playerId === liarPlayerId;

  const currentMetadata = room?.currentQuestion?.metadata || {};
  const civilianWord = currentMetadata.civilianWord || 'ชานมไข่มุก';
  const liarWord = currentMetadata.liarWord || 'กาแฟดำ';
  const mySecretWord = isLiar ? liarWord : civilianWord;
  const discussionPrompt = currentMetadata.discussionPrompt || room?.currentQuestion?.text || 'บอกใบ้สิ่งที่คุณได้ โดยห้ามพูดชื่อคำลับตรงๆ';

  // Handle voting
  const handleVote = (votedPlayerId: string) => {
    if (selectedVote || votedPlayerId === playerId) return;
    setSelectedVote(votedPlayerId);
    sound.playClick();
    hapticService.light();
    submitAnswer(votedPlayerId);
  };

  const isRevealed = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const allSubmitted = (room?.submittedPlayers || []).length >= playerList.length;

  // Auto-reveal when all players voted
  useEffect(() => {
    if (allSubmitted && !isRevealed && isHost && room?.gamePhase !== 'revealing') {
      revealAnswers();
    }
  }, [allSubmitted, isRevealed, isHost]);

  // Authoritative scoring on host
  useEffect(() => {
    if (isRevealed && !scoreCalculatedRef.current && isHost && room?.answers) {
      scoreCalculatedRef.current = true;
      const votes: Record<string, number> = {};

      for (const [, votedTarget] of Object.entries(room.answers)) {
        votes[votedTarget] = (votes[votedTarget] || 0) + 1;
      }

      // Find player with highest votes
      let mostVotedPlayerId = '';
      let maxVotes = -1;
      for (const [target, count] of Object.entries(votes)) {
        if (count > maxVotes) {
          maxVotes = count;
          mostVotedPlayerId = target;
        }
      }

      const currentScores = room.scores || {};
      const newScores = { ...currentScores };

      const liarCaught = mostVotedPlayerId === liarPlayerId;

      if (liarCaught) {
        // Civilians win 500 pts
        playerList.forEach((pId) => {
          if (pId !== liarPlayerId) {
            newScores[pId] = (newScores[pId] || 0) + 500;
          }
        });
      } else {
        // Liar fooled the group, wins 1000 pts
        newScores[liarPlayerId] = (newScores[liarPlayerId] || 0) + 1000;
      }

      updateScores(newScores);
    }
  }, [isRevealed, isHost, room?.answers, liarPlayerId]);

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-xl mx-auto w-full select-none">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-indigo-100 text-indigo-800 text-xs font-black rounded-full border border-indigo-200 shadow-xs flex items-center gap-1">
            <Search className="w-3.5 h-3.5" /> รอบที่ {currentRoundNum} / {maxRounds}
          </span>
        </div>
        <div className="text-xs font-bold text-slate-500 flex items-center gap-1 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-xs">
          <Clock className="w-3.5 h-3.5 text-slate-400" /> จับสายลับโกหก
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 w-full flex flex-col items-center justify-center my-auto">
        {!isRevealed ? (
          <div className="w-full space-y-4">
            {/* Step 1: Secret Role Card */}
            {phase === 'role_reveal' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl text-center"
              >
                <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
                  <Search className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-black text-slate-800 mb-1">การ์ดบทบาทลับของคุณ</h3>
                <p className="text-xs text-slate-500 mb-6">แตะและกดค้างไว้เพื่อดูคำลับของคุณ ระวังคนข้างๆ แอบมอง!</p>

                {/* Hidden Word Box */}
                <div
                  onMouseDown={() => setShowSecretWord(true)}
                  onMouseUp={() => setShowSecretWord(false)}
                  onTouchStart={() => setShowSecretWord(true)}
                  onTouchEnd={() => setShowSecretWord(false)}
                  className={`min-h-[120px] rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition-all border-2 ${
                    showSecretWord
                      ? isLiar
                        ? 'bg-rose-50 border-rose-400 text-rose-800'
                        : 'bg-emerald-50 border-emerald-400 text-emerald-800'
                      : 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {showSecretWord ? (
                    <div>
                      <div className="text-xs font-black uppercase tracking-wider mb-1">
                        {isLiar ? '🕵️ บทบาท: คนโกหก / สายลับ' : '👥 บทบาท: ฝ่ายประชาชน'}
                      </div>
                      <div className="text-3xl font-black">{mySecretWord}</div>
                      <p className="text-[11px] mt-1 text-slate-500">
                        {isLiar ? '(คุณได้คำใบ้ที่ต่างจากเพื่อน ต้องแอบเนียนฟังเพื่อน)' : '(เพื่อนฝ่ายเดียวกันได้คำนี้เหมือนกัน)'}
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1">
                      <Eye className="w-7 h-7 text-indigo-400 animate-bounce" />
                      <span className="text-sm font-bold text-slate-300">แตะค้างไว้เพื่อเปิดดูคำลับ 👁️</span>
                    </div>
                  )}
                </div>

                <Button
                  onClick={() => {
                    setPhase('discussion');
                    sound.playClick();
                  }}
                  className="w-full mt-6 py-4 text-base font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-lg"
                >
                  พร้อมพูดคุยแล้ว ➔
                </Button>
              </motion.div>
            )}

            {/* Step 2: Discussion Phase */}
            {phase === 'discussion' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl text-center"
              >
                <div className="flex items-center justify-center gap-2 mb-2">
                  <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
                    ⏱️ เวลาสนทนา: {discussionTime} วินาที
                  </span>
                </div>
                <h3 className="text-xl font-black text-slate-800 mb-2">ช่วงพูดคุยและจับพิรุธ! 🗣️</h3>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-6 text-left">
                  <p className="text-xs font-bold text-slate-400 mb-1">โจทย์พูดคุย:</p>
                  <p className="text-base font-bold text-slate-800">{discussionPrompt}</p>
                  <p className="text-xs text-indigo-600 mt-2 font-medium">💡 ผลัดกันพูด 1 ประโยค ห้ามพูดชื่อคำลับตรงๆ!</p>
                </div>

                <Button
                  onClick={() => {
                    setPhase('voting');
                    sound.playClick();
                  }}
                  className="w-full py-4 text-base font-bold bg-amber-500 hover:bg-amber-600 text-white rounded-2xl shadow-lg"
                >
                  <Vote className="w-5 h-5 mr-2 inline" /> เริ่มโหวตจับคนโกหกเลย ➔
                </Button>
              </motion.div>
            )}

            {/* Step 3: Voting Phase */}
            {phase === 'voting' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl"
              >
                <div className="text-center mb-4">
                  <h3 className="text-xl font-black text-slate-800">โหวตเลือกคนที่คิดว่าโกหก! 🕵️</h3>
                  <p className="text-xs font-bold text-slate-400">เลือกเพื่อน 1 คนที่คุณสงสัยมากที่สุด (ห้ามโหวตตัวเอง)</p>
                </div>

                <div className="space-y-2 mb-4">
                  {playerList.map((pId) => {
                    const isSelf = pId === playerId;
                    const pName = room?.players?.[pId]?.name || 'ผู้เล่น';
                    const isChosen = selectedVote === pId;

                    return (
                      <button
                        key={pId}
                        disabled={isSelf || Boolean(selectedVote)}
                        onClick={() => handleVote(pId)}
                        className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all text-left ${
                          isChosen
                            ? 'bg-indigo-600 border-indigo-700 text-white shadow-md'
                            : isSelf
                            ? 'bg-slate-50 border-slate-100 opacity-50 cursor-not-allowed text-slate-400'
                            : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar name={pName} size="sm" />
                          <span className="font-bold text-sm">
                            {pName} {isSelf && '(ตัวเอง)'}
                          </span>
                        </div>
                        {isChosen && <CheckCircle2 className="w-5 h-5 text-white" />}
                      </button>
                    );
                  })}
                </div>

                {selectedVote && (
                  <p className="text-center text-xs font-bold text-indigo-600 animate-pulse">
                    โหวตแล้ว! กำลังรอผลโหวตจากเพื่อนๆ ในห้อง...
                  </p>
                )}
              </motion.div>
            )}
          </div>
        ) : (
          /* Step 4: Reveal Phase */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full bg-white rounded-3xl p-6 border border-slate-200 shadow-xl text-center"
          >
            <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Trophy className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-black text-slate-800 mb-1">เฉลยผลการจับคนโกหก!</h3>
            
            <div className="my-5 p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="text-xs font-black text-slate-400 uppercase mb-1">คนโกหก (Liar) ประจำรอบนี้คือ:</div>
              <div className="text-2xl font-black text-rose-600">
                🕵️ {room?.players?.[liarPlayerId]?.name || 'คนโกหก'}
              </div>
              <div className="flex justify-center gap-4 mt-3 pt-3 border-t border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400">คำประชาชน: </span>
                  <span className="font-bold text-emerald-700">{civilianWord}</span>
                </div>
                <div>
                  <span className="text-slate-400">คำคนโกหก: </span>
                  <span className="font-bold text-rose-700">{liarWord}</span>
                </div>
              </div>
            </div>

            {/* Host Advance Button */}
            {isHost && (
              <Button
                onClick={handleNextRound}
                disabled={isTransitioning}
                className="w-full py-4 text-base font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-lg mt-4"
              >
                {currentRoundNum >= maxRounds ? 'ดูผลคะแนนรวม 🏆' : 'ไปรอบถัดไป ➔'}
              </Button>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
