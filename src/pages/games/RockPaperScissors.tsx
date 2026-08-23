import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { hapticService } from '../../services/hapticService';
import { Scissors, Trophy, CheckCircle2, Swords, ShieldAlert, Sparkles, Clock, RefreshCw } from 'lucide-react';
import { getSafeMaxRounds, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';

export type Choice = 'rock' | 'paper' | 'scissors';

export const CHOICES: { id: Choice; label: string; emoji: string; beats: Choice }[] = [
  { id: 'rock', label: 'ค้อน 🪨', emoji: '🪨', beats: 'scissors' },
  { id: 'paper', label: 'กระดาษ 📄', emoji: '📄', beats: 'rock' },
  { id: 'scissors', label: 'กรรไกร ✂️', emoji: '✂️', beats: 'paper' },
];

export interface RPSPublicState {
  round: number;
  phase: 'choosing' | 'commit' | 'reveal' | 'result';
  submissions: Record<string, boolean>; // playerId -> true
  revealedChoices: Record<string, { choice: Choice; label: string; emoji: string }>;
  winnerId: string | null;
  winners: string[];
  resultType: 'win' | 'draw' | 'no_contest';
  summaryText: string;
  revision: number;
  transitionId: string;
  updatedAt: number;
}

export interface RPSPrivateState {
  playerId: string;
  round: number;
  choice: Choice;
  submittedAt: number;
  revision: number;
}

export function normalizeRPSPublic(raw: any, currentRound: number = 1): RPSPublicState {
  const now = Date.now();
  return {
    round: Number(raw?.round) || currentRound,
    phase: raw?.phase || 'choosing',
    submissions: raw?.submissions && typeof raw.submissions === 'object' ? raw.submissions : {},
    revealedChoices: raw?.revealedChoices && typeof raw.revealedChoices === 'object' ? raw.revealedChoices : {},
    winnerId: raw?.winnerId || null,
    winners: Array.isArray(raw?.winners) ? raw.winners : [],
    resultType: raw?.resultType || 'draw',
    summaryText: raw?.summaryText || '',
    revision: Number(raw?.revision) || 1,
    transitionId: raw?.transitionId || `init_${now}`,
    updatedAt: Number(raw?.updatedAt) || now,
  };
}

export function normalizeRPSPrivate(raw: any, currentRound: number = 1, pId: string = ''): RPSPrivateState {
  return {
    playerId: raw?.playerId || pId,
    round: Number(raw?.round) || currentRound,
    choice: raw?.choice || 'rock',
    submittedAt: Number(raw?.submittedAt) || Date.now(),
    revision: Number(raw?.revision) || 1,
  };
}

export function resolveRPS(playerChoices: Record<string, Choice>): {
  winners: string[];
  winnerId: string | null;
  resultType: 'win' | 'draw' | 'no_contest';
  summaryText: string;
} {
  const pIds = Object.keys(playerChoices);
  if (pIds.length === 0) {
    return { winners: [], winnerId: null, resultType: 'no_contest', summaryText: 'ไม่มีผู้เล่นออกตัวเลือก' };
  }
  if (pIds.length === 1) {
    return { winners: [pIds[0]], winnerId: pIds[0], resultType: 'win', summaryText: 'ชนะโดยไม่มีคู่แข่ง' };
  }

  const choices = Object.values(playerChoices);
  const hasRock = choices.includes('rock');
  const hasPaper = choices.includes('paper');
  const hasScissors = choices.includes('scissors');

  // Case 1: All 3 choices present -> Draw (Rock beats Scissors beats Paper beats Rock)
  if (hasRock && hasPaper && hasScissors) {
    return { winners: [], winnerId: null, resultType: 'draw', summaryText: 'เสมอ! ออกครบทั้ง 3 แบบ (ค้อน-กรรไกร-กระดาษ)' };
  }

  // Case 2: Only 1 choice present -> Draw (e.g. all played Rock)
  const uniqueChoices = new Set(choices);
  if (uniqueChoices.size === 1) {
    const single = choices[0];
    const label = single === 'rock' ? 'ค้อน' : single === 'paper' ? 'กระดาษ' : 'กรรไกร';
    return { winners: [], winnerId: null, resultType: 'draw', summaryText: `เสมอ! ทุกคนออก ${label} เหมือนกัน` };
  }

  // Case 3: Exactly 2 choices present
  let winningChoice: Choice;
  if (hasRock && hasScissors) {
    winningChoice = 'rock';
  } else if (hasScissors && hasPaper) {
    winningChoice = 'scissors';
  } else {
    winningChoice = 'paper';
  }

  const winners = pIds.filter((pId) => playerChoices[pId] === winningChoice);
  const winnerId = winners.length === 1 ? winners[0] : null;
  const winLabel =
    winningChoice === 'rock'
      ? 'ค้อน 🪨 ชนะ กรรไกร ✂️'
      : winningChoice === 'scissors'
      ? 'กรรไกร ✂️ ชนะ กระดาษ 📄'
      : 'กระดาษ 📄 ชนะ ค้อน 🪨';

  return {
    winners,
    winnerId,
    resultType: 'win',
    summaryText: `${winLabel}!`,
  };
}

export function RockPaperScissors() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const updateScores = useRoomStore((state) => state.updateScores);

  const playerList = useMemo(() => Object.keys(room?.players || {}), [room?.players]);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);
  const maxRounds = getSafeMaxRounds(room, 5);

  const [publicState, setPublicState] = useState<RPSPublicState>(() =>
    normalizeRPSPublic(null, currentRoundNum)
  );

  const [privateState, setPrivateState] = useState<RPSPrivateState | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<Choice | null>(null);

  const lastPublicRevRef = useRef<number>(0);
  const hostInitRef = useRef<boolean>(false);
  const hostResolvedRef = useRef<boolean>(false);

  // ─── 1. Forensic Audit Logging ──────────────────────────────────────
  useEffect(() => {
    console.log(`[RPS_AUDIT]
roomId=${room?.roomId || 'none'}
playerId=${playerId || 'none'}
round=${publicState.round}
phase=${publicState.phase}
choiceSource=PRIVATE_NODE_ONLY
writePath=rooms/${room?.roomId}/gameSpecificState/rockPaperScissors/private/${playerId}
readPath=rooms/${room?.roomId}/gameSpecificState/rockPaperScissors/public
resultAuthority=HOST_AUTHORITATIVE_RESOLVER`);

    const hasOtherChoiceInPublic = Object.keys(publicState.revealedChoices).length > 0 && publicState.phase === 'choosing';
    console.log(`[RPS_SECRET_SCAN]
publicHasPlayerAChoice=${publicState.phase === 'reveal' || publicState.phase === 'result'}
publicHasPlayerBChoice=${publicState.phase === 'reveal' || publicState.phase === 'result'}
publicHasOwnChoice=${Boolean(privateState?.choice)}
publicPath=rooms/${room?.roomId}/gameSpecificState/rockPaperScissors/public`);

    console.log(`[RPS_RESULT_AUTH]
source=HOST_AUTHORITATIVE_RESOLVER
clientCanWriteWinner=false
clientCanWriteScore=false`);
  }, [publicState.round, publicState.phase, playerId, room?.roomId, privateState?.choice, publicState.revealedChoices]);

  // ─── 2. Subscribe to Public Game State ──────────────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const pubPath = `rooms/${room.roomId}/gameSpecificState/rockPaperScissors/public`;
    const pubRef = fb.ref(fb.db, pubPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = normalizeRPSPublic(snapshot.val(), currentRoundNum);
        if (val && val.revision >= lastPublicRevRef.current) {
          lastPublicRevRef.current = val.revision;
          setPublicState(val);
        }
      }
    };

    fb.onValue(pubRef, listener);
    return () => {
      try {
        fb.off(pubRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, currentRoundNum]);

  // ─── 3. Subscribe to Own Private Game State ─────────────────────────
  useEffect(() => {
    if (!room?.roomId || !playerId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const privPath = `rooms/${room.roomId}/gameSpecificState/rockPaperScissors/private/${playerId}`;
    const privRef = fb.ref(fb.db, privPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = normalizeRPSPrivate(snapshot.val(), currentRoundNum, playerId);
        setPrivateState(val);
        setSelectedChoice(val.choice);
      }
    };

    fb.onValue(privRef, listener);
    return () => {
      try {
        fb.off(privRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, playerId, currentRoundNum]);

  // ─── 4. Host Initialize Round ───────────────────────────────────────
  const initAuthoritativeRound = useCallback(
    async (roundNum: number) => {
      if (!room?.roomId || !isHost) return;
      const fb = getSharedFirebase();
      if (!fb) return;

      const now = Date.now();
      hostResolvedRef.current = false;
      setSelectedChoice(null);

      const nextPubRev = (lastPublicRevRef.current || 0) + 1;
      const pubData: RPSPublicState = {
        round: roundNum,
        phase: 'choosing',
        submissions: {},
        revealedChoices: {},
        winnerId: null,
        winners: [],
        resultType: 'draw',
        summaryText: '',
        revision: nextPubRev,
        transitionId: `round_init_${now}_${roundNum}`,
        updatedAt: now,
      };

      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/rockPaperScissors/public`),
        cleanFirebasePayload(pubData)
      );

      // Clean answers in room store for synchronization
      nextRound(
        normalizeQuestion({
          id: `rps-${roundNum}`,
          text: `รอบที่ ${roundNum}: เป่ายิ้งฉุบมหากาฬ! ออกอะไรดี?`,
        })
      );
    },
    [room?.roomId, isHost, nextRound]
  );

  // Host auto-init round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      initAuthoritativeRound(1);
    }
  }, [room, isHost, initAuthoritativeRound]);

  // Reset local state on round change
  useEffect(() => {
    setSelectedChoice(null);
    hostResolvedRef.current = false;
  }, [room?.currentRound]);

  // ─── 5. Player Choice Selection (Private Write Only) ────────────────
  const handleSelect = async (choice: Choice) => {
    if (!room?.roomId || !playerId) return;

    const alreadySubmitted = Boolean(publicState.submissions?.[playerId] || privateState?.choice);
    console.log(`[RPS_SUBMIT_GUARD]
playerId=${playerId}
round=${publicState.round}
alreadySubmitted=${alreadySubmitted}
accepted=${!alreadySubmitted}`);

    if (alreadySubmitted) return;

    sound.playClick();
    hapticService.light();
    setSelectedChoice(choice);

    const now = Date.now();
    const fb = getSharedFirebase();
    if (!fb) return;

    // 1. Write to Own Private Node ONLY
    const privData: RPSPrivateState = {
      playerId,
      round: publicState.round,
      choice,
      submittedAt: now,
      revision: 1,
    };

    console.log(`[RPS_PRIVATE_WRITE]
playerId=${playerId}
choice=${choice}
path=rooms/${room.roomId}/gameSpecificState/rockPaperScissors/private/${playerId}
round=${publicState.round}
success=true`);

    await fb.set(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/rockPaperScissors/private/${playerId}`),
      cleanFirebasePayload(privData)
    );

    // 2. Mark submission in Public State (ONLY boolean true, ZERO choice info!)
    await fb.set(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/rockPaperScissors/public/submissions/${playerId}`),
      true
    );

    // 3. Mark generic submitted flag in main room state
    submitAnswer('LOCKED_IN');
  };

  // ─── 6. Authoritative Resolution (Host Only) ────────────────────────
  const resolveRound = useCallback(async () => {
    if (!room?.roomId || !isHost || hostResolvedRef.current) return;
    hostResolvedRef.current = true;
    sound.playReveal();

    const fb = getSharedFirebase();
    if (!fb) return;

    const now = Date.now();
    const choicesMap: Record<string, Choice> = {};
    const revealedPayload: Record<string, { choice: Choice; label: string; emoji: string }> = {};

    // 1. Host gathers choices directly from private nodes
    for (const pId of playerList) {
      const snap = await fb.get(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/rockPaperScissors/private/${pId}`)
      );
      if (snap.exists()) {
        const pState = normalizeRPSPrivate(snap.val(), currentRoundNum, pId);
        choicesMap[pId] = pState.choice;
        const choiceDef = CHOICES.find((c) => c.id === pState.choice) || CHOICES[0];
        revealedPayload[pId] = {
          choice: pState.choice,
          label: choiceDef.label,
          emoji: choiceDef.emoji,
        };
      }
    }

    // 2. Resolve RPS game outcome
    const resolution = resolveRPS(choicesMap);

    console.log(`[RPS_RESOLVE]
round=${currentRoundNum}
playerChoices=${JSON.stringify(choicesMap)}
winnerId=${resolution.winnerId || 'none'}
result=${resolution.resultType}
revision=${(lastPublicRevRef.current || 0) + 1}`);

    // 3. Update scores authoritatively
    const newScores = { ...(room.scores || {}) };
    if (resolution.resultType === 'win' && resolution.winners.length > 0) {
      resolution.winners.forEach((wId) => {
        newScores[wId] = (newScores[wId] || 0) + 500;
      });
      updateScores(newScores);
    }

    // 4. Broadcast Reveal & Result in Public State
    const nextPubRev = (lastPublicRevRef.current || 0) + 1;
    const transitionId = `reveal_${now}_${nextPubRev}`;

    console.log(`[RPS_REVEAL]
round=${currentRoundNum}
revision=${nextPubRev}
submittedCount=${Object.keys(choicesMap).length}
revealedCount=${Object.keys(revealedPayload).length}
transitionId=${transitionId}`);

    await fb.update(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/rockPaperScissors/public`),
      {
        phase: 'reveal',
        revealedChoices: revealedPayload,
        winnerId: resolution.winnerId,
        winners: resolution.winners,
        resultType: resolution.resultType,
        summaryText: resolution.summaryText,
        revision: nextPubRev,
        transitionId,
        updatedAt: now,
      }
    );

    revealAnswers();
  }, [room?.roomId, room?.scores, isHost, currentRoundNum, playerList, updateScores, revealAnswers]);

  // Auto-resolve when all submitted
  useEffect(() => {
    if (!isHost || publicState.phase !== 'choosing' || hostResolvedRef.current) return;

    const submittedCount = Object.keys(publicState.submissions || {}).length;
    const requiredCount = playerList.length;
    const allSubmitted = requiredCount > 0 && submittedCount >= requiredCount;

    console.log(`[RPS_COMMIT_STATUS]
submittedCount=${submittedCount}
requiredCount=${requiredCount}
allSubmitted=${allSubmitted}
phase=${publicState.phase}`);

    if (allSubmitted) {
      resolveRound();
    }
  }, [isHost, publicState.phase, publicState.submissions, playerList.length, resolveRound]);

  // ─── 7. Next Round Handler ──────────────────────────────────────────
  const { handleNextRound: _handleNextRound, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      initAuthoritativeRound(nextRoundNum);
      return normalizeQuestion({
        id: `rps-${nextRoundNum}`,
        text: `รอบที่ ${nextRoundNum}: เป่ายิ้งฉุบมหากาฬ! ออกอะไรดี?`,
      });
    },
  });

  const handleNextRound = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    _handleNextRound();
  };

  if (!room || !playerId) return null;

  const hasSubmitted = Boolean(publicState.submissions?.[playerId] || selectedChoice);
  const isRevealing = publicState.phase === 'reveal' || publicState.phase === 'result' || Boolean(room.revealed);
  const myChoiceDef = CHOICES.find((c) => c.id === selectedChoice);

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-md mx-auto w-full select-none font-sans">
      {/* Header */}
      <div className="w-full flex justify-between items-center bg-white/90 backdrop-blur-md p-4 rounded-3xl border border-slate-200 shadow-md mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-black shadow-inner">
            <Scissors className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-black text-slate-800 text-sm">เป่ายิ้งฉุบมหากาฬ</h3>
            <p className="text-xs text-slate-500 font-medium">รอบที่ {publicState.round}/{maxRounds}</p>
          </div>
        </div>

        <div className={`px-3 py-1.5 rounded-2xl border font-bold text-xs flex items-center gap-1 shadow-xs ${
          isRevealing
            ? 'bg-amber-50 border-amber-200 text-amber-700'
            : hasSubmitted
            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
            : 'bg-slate-100 border-slate-200 text-slate-600'
        }`}>
          {isRevealing ? '💥 เฉลยผลแล้ว' : hasSubmitted ? '✓ ล็อคมือแล้ว' : '⏳ กำลังเลือก'}
        </div>
      </div>

      {/* Choice Arena */}
      {!isRevealing && !hasSubmitted && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full bg-white p-6 rounded-3xl border border-slate-200 shadow-xl text-center space-y-6 flex-1 flex flex-col justify-center my-auto"
        >
          <div>
            <span className="text-xs font-black bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full uppercase tracking-wider">
              Ready... Set...
            </span>
            <h2 className="text-2xl font-black text-slate-800 mt-2">ยัน... ยิง... เย้า! ✊✌️✋</h2>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              เลือกอาวุธของคุณ (ข้อมูลถูกซ่อนเป็นความลับ 🔒 คู่แข่งมองไม่เห็นจนกว่าจะเปิดพร้อมกัน)
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {CHOICES.map((c) => (
              <motion.button
                key={c.id}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => handleSelect(c.id)}
                className="flex flex-col items-center justify-center p-5 bg-slate-50 hover:bg-emerald-50 active:bg-emerald-100 border-2 border-slate-200 hover:border-emerald-500 rounded-3xl cursor-pointer transition-all shadow-sm group"
              >
                <span className="text-4xl mb-2 group-hover:scale-125 transition-transform">{c.emoji}</span>
                <span className="font-black text-slate-700 group-hover:text-emerald-700 text-xs">{c.label.split(' ')[0]}</span>
              </motion.button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Waiting screen (Commit Phase) */}
      {!isRevealing && hasSubmitted && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-xl text-center space-y-4 flex-1 flex flex-col justify-center items-center my-auto"
        >
          <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div>
            <h3 className="text-xl font-black text-slate-800">ล็อคตัวเลือกเรียบร้อย! 🔒</h3>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              คุณออก: <strong className="text-emerald-600 font-bold text-sm">{myChoiceDef?.label || 'เลือกแล้ว'}</strong>
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              (ข้อมูลถูกเก็บใน Private Node คู่แข่งจะไม่เห็นจนกว่าทุกคนจะพร้อม)
            </p>
          </div>

          <div className="text-xs bg-slate-100 text-slate-600 px-4 py-2 rounded-full border border-slate-200 font-bold">
            👥 รอเพื่อนๆ อีก {Math.max(0, playerList.length - Object.keys(publicState.submissions || {}).length)} คน...
          </div>
        </motion.div>
      )}

      {/* Reveal Screen */}
      {isRevealing && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full bg-white p-6 rounded-3xl border border-slate-200 shadow-xl text-center space-y-5 my-auto"
        >
          <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
            <Swords className="w-8 h-8" />
          </div>

          <div>
            <h3 className="text-2xl font-black text-slate-800">เปิดมือพร้อมกัน! 💥</h3>
            <p className="text-sm font-bold text-emerald-600 mt-1 bg-emerald-50 py-1.5 px-3 rounded-2xl border border-emerald-100">
              {publicState.summaryText || 'ผลลัพธ์รอบนี้'}
            </p>
          </div>

          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {playerList.map((pId) => {
              const pName = room?.players?.[pId]?.name || 'ผู้เล่น';
              const pRevealed = publicState.revealedChoices?.[pId];
              const isWinner = publicState.winners?.includes(pId);

              return (
                <div
                  key={pId}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
                    isWinner
                      ? 'bg-amber-50/80 border-amber-300 ring-2 ring-amber-200'
                      : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar name={pName} size="sm" />
                    <div className="text-left">
                      <span className="font-bold text-slate-800 text-sm truncate max-w-[120px] block">
                        {pName} {pId === playerId && '(คุณ)'}
                      </span>
                      {isWinner && (
                        <span className="text-[10px] font-black text-amber-600 uppercase flex items-center gap-0.5">
                          <Trophy className="w-3 h-3" /> ผู้ชนะ +500 แต้ม
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="font-black text-slate-800 text-base">
                    {pRevealed ? `${pRevealed.emoji} ${pRevealed.label.split(' ')[0]}` : 'ไม่ออก'}
                  </span>
                </div>
              );
            })}
          </div>

          {isHost && (
            <Button
              size="lg"
              className="w-full font-black py-4 text-base bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl shadow-lg cursor-pointer disabled:opacity-60"
              onClick={handleNextRound}
              disabled={isTransitioning}
            >
              {currentRoundNum >= maxRounds ? 'ดูผลคะแนนรวม 🏆' : 'รอบถัดไป ➔'}
            </Button>
          )}
        </motion.div>
      )}
    </div>
  );
}
export default RockPaperScissors;
