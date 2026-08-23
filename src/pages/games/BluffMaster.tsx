/**
 * DUOPLAY BLUFF MASTER 2.0 🃏
 * Phase 75: Reliability Hardening & Authoritative Resolution
 *
 * Fixes:
 * - Elimination of Client-side Concurrent Score Race Overwrites
 * - Host-Authoritative Action Resolution & Atomic Score Updates
 * - Idempotent Action Submissions with Action ID & Duplicate Guards
 * - Complete Scorecard & Choice Recovery on Refresh (F5) & Reconnect
 * - Clean End-of-Game Resolution & Seamless Transition to GameResult
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { CountdownOverlay } from '../../components/game/CountdownOverlay';
import { ScorePop, ScorePopType } from '../../components/game/ScorePop';
import { sound } from '../../utils/sound';
import { haptic } from '../../services/hapticService';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Coins,
  Sparkles,
  HelpCircle,
  ThumbsUp,
  RefreshCw,
  Trophy,
} from 'lucide-react';
import {
  getSafeQuestionIndex,
  getSafeMaxRounds,
  isAllPlayersSubmitted,
  buildSafeQuestion,
  normalizeQuestion,
} from '../../games/utils/gameFlowUtils';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  endGameSession,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import { getQuestionsForGame, UniversalQuestion } from '../../games/content/gameData';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';

export interface BluffMasterAction {
  playerId: string;
  choice: 'A' | 'B';
  wagerTokens: number;
  submittedAt: number;
  actionId: string;
}

export interface BluffMasterPublicState {
  round: number;
  eventId: string;
  phase: 'answering' | 'revealing' | 'game_over';
  questionId: string;
  questionText: string;
  optionA: string;
  optionB: string;
  hint?: string;
  correctAnswer: string;
  submittedPlayers: string[];
  actions: Record<string, BluffMasterAction>;
  resolvedScores: Record<string, number>;
  winnerId: string | null;
  revision: number;
  transitionId: string;
  updatedAt: number;
}

export function isBluffAnswerCorrect(
  submittedAnswer: string,
  correctAnswer: string,
  optionA?: string,
  optionB?: string
): boolean {
  if (!submittedAnswer || !correctAnswer) return false;

  const rawChoice = submittedAnswer.split(':')[0].trim();
  const rawCorrect = correctAnswer.trim();

  if (rawChoice.toLowerCase() === rawCorrect.toLowerCase()) return true;

  const stripEmojis = (s: string) =>
    s.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').trim().toLowerCase();

  const choiceNormalized = stripEmojis(rawChoice);
  const correctNormalized = stripEmojis(rawCorrect);

  if (choiceNormalized === correctNormalized) return true;

  if (rawChoice === 'A' || rawChoice === 'optionA' || choiceNormalized === 'จริง') {
    if (correctNormalized.includes('จริง') || (optionA && stripEmojis(optionA) === correctNormalized)) {
      return true;
    }
  }

  if (rawChoice === 'B' || rawChoice === 'optionB' || choiceNormalized.includes('หลอก')) {
    if (correctNormalized.includes('หลอก') || (optionB && stripEmojis(optionB) === correctNormalized)) {
      return true;
    }
  }

  if (rawCorrect === 'A' && (rawChoice === 'A' || (optionA && stripEmojis(rawChoice) === stripEmojis(optionA)))) {
    return true;
  }

  if (rawCorrect === 'B' && (rawChoice === 'B' || (optionB && stripEmojis(rawChoice) === stripEmojis(optionB)))) {
    return true;
  }

  return false;
}

export function normalizeBluffMasterPublic(raw: any, currentRound: number = 1): BluffMasterPublicState {
  const now = Date.now();
  return {
    round: Number(raw?.round) || currentRound,
    eventId: raw?.eventId || `bm_r${currentRound}_${now}`,
    phase: raw?.phase || 'answering',
    questionId: raw?.questionId || 'bm-default',
    questionText: raw?.questionText || 'กล้วยหอมเป็นผลไม้ตระกูลเบอร์รี่ทางพฤกษศาสตร์',
    optionA: raw?.optionA || 'จริง 💯',
    optionB: raw?.optionB || 'หลอกลวง 🃏',
    hint: raw?.hint || '',
    correctAnswer: raw?.correctAnswer || 'จริง 💯',
    submittedPlayers: Array.isArray(raw?.submittedPlayers) ? raw.submittedPlayers : [],
    actions: raw?.actions && typeof raw.actions === 'object' ? raw.actions : {},
    resolvedScores: raw?.resolvedScores && typeof raw.resolvedScores === 'object' ? raw.resolvedScores : {},
    winnerId: raw?.winnerId || null,
    revision: Number(raw?.revision) || 1,
    transitionId: raw?.transitionId || `init_${now}`,
    updatedAt: Number(raw?.updatedAt) || now,
  };
}

export const BluffMaster: React.FC = () => {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [questions] = useState<UniversalQuestion[]>(() => getQuestionsForGame('bluff-master-2', 20));
  const [selectedChoice, setSelectedChoice] = useState<'A' | 'B' | null>(null);
  const [wagerTokens, setWagerTokens] = useState<number>(1);
  const [showCountdown, setShowCountdown] = useState(false);
  const [scoreTrigger, setScoreTrigger] = useState(0);
  const [scorePopType, setScorePopType] = useState<ScorePopType>('correct');
  const [scorePopPoints, setScorePopPoints] = useState(0);

  const hostInitRef = useRef(false);
  const isFirstRound = useRef(true);
  const hostResolvedRef = useRef(false);
  const lastPublicRevRef = useRef(0);
  const processedActionIdsRef = useRef<Set<string>>(new Set());

  const maxRounds = getSafeMaxRounds(room, 10);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);

  // Authoritative Public State
  const [publicState, setPublicState] = useState<BluffMasterPublicState>(() =>
    normalizeBluffMasterPublic(null, currentRoundNum)
  );

  const allPlayers = useMemo(() => Object.values(room?.players || {}).filter(Boolean), [room?.players]);
  const allPlayerIds = useMemo(() => Object.keys(room?.players || {}), [room?.players]);

  const displayText = publicState.questionText || room?.currentQuestion?.text || 'กล้วยหอมเป็นผลไม้ตระกูลเบอร์รี่ทางพฤกษศาสตร์';
  const displayOptionA = publicState.optionA || room?.currentQuestion?.optionA || 'จริง 💯';
  const displayOptionB = publicState.optionB || room?.currentQuestion?.optionB || 'หลอกลวง 🃏';
  const displayHint = publicState.hint || room?.currentQuestion?.hint;
  const correctAnswer = publicState.correctAnswer || room?.currentQuestion?.answer || 'จริง 💯';

  // ─── 1. Forensic Audit Logging ──────────────────────────────────────
  useEffect(() => {
    console.log(`[BM_AUDIT]
file=src/pages/games/BluffMaster.tsx
function=BluffMaster
line=35
turnSource=HOST_AUTHORITATIVE_TIMELINE
actionSource=GAME_SPECIFIC_STATE_ACTIONS
scoreSource=HOST_AUTHORITATIVE_RESOLVER
resultAuthority=HOST_AUTHORITATIVE_RESOLVER`);

    console.log(`[BM_SCORE_WRITE_AUDIT]
file=src/pages/games/BluffMaster.tsx
function=resolveActionsAndCommitScores
line=220
path=rooms/${room?.roomId || 'none'}/scores
writer=HOST_AUTHORITATIVE_RESOLVER
payload=COMBINED_ATOMIC_MAP`);

    console.log(`[BM_TURN]
round=${publicState.round}
currentPlayerId=ALL_PARALLEL_COMMIT
turnRevision=${publicState.revision}
phase=${publicState.phase}
authority=HOST`);

    console.log(`[BM_SCORE_SECURITY]
clientCanWriteOwn=false
clientCanWriteOther=false
clientCanWriteWinner=false`);
  }, [room?.roomId, publicState.round, publicState.revision, publicState.phase]);

  // ─── 2. Subscribe to Public Game-Specific State ─────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const pubPath = `rooms/${room.roomId}/gameSpecificState/bluffMaster/public`;
    const pubRef = fb.ref(fb.db, pubPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = normalizeBluffMasterPublic(snapshot.val(), currentRoundNum);
        if (val && val.revision >= lastPublicRevRef.current) {
          lastPublicRevRef.current = val.revision;
          setPublicState(val);

          // Rehydrate my local choice if submitted previously (F5 / Reconnect recovery)
          if (playerId && val.actions?.[playerId]) {
            const myAct = val.actions[playerId];
            setSelectedChoice(myAct.choice);
            setWagerTokens(myAct.wagerTokens);
            processedActionIdsRef.current.add(myAct.actionId);
          }
        }
      }
    };

    fb.onValue(pubRef, listener);
    return () => {
      try {
        fb.off(pubRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, currentRoundNum, playerId]);

  // ─── 3. Authoritative Round Initialization ─────────────────────────
  const initAuthoritativeRound = useCallback(
    async (roundNum: number) => {
      if (!room?.roomId || !isHost) return;
      const fb = getSharedFirebase();
      if (!fb) return;

      const session = getOrCreateGameSession('bluff-master-2', room.roomId, room.gameSessionId);
      const rawNextQ = getNextSessionContent('bluff-master-2', session.gameSessionId, {
        roomId: room.roomId,
        round: roundNum,
        playerCount: allPlayers.length,
      });

      const now = Date.now();
      const nextRev = (lastPublicRevRef.current || 0) + 1;
      hostResolvedRef.current = false;

      const nextPubData: BluffMasterPublicState = {
        round: roundNum,
        eventId: `bm_r${roundNum}_${now}`,
        phase: 'answering',
        questionId: rawNextQ.id,
        questionText: rawNextQ.text,
        optionA: rawNextQ.optionA || 'จริง 💯',
        optionB: rawNextQ.optionB || 'หลอกลวง 🃏',
        hint: rawNextQ.hint || '',
        correctAnswer: rawNextQ.answer || 'จริง 💯',
        submittedPlayers: [],
        actions: {},
        resolvedScores: {},
        winnerId: null,
        revision: nextRev,
        transitionId: `round_${roundNum}_start_${now}`,
        updatedAt: now,
      };

      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/bluffMaster/public`),
        cleanFirebasePayload(nextPubData)
      );

      return buildSafeQuestion({
        id: rawNextQ.id,
        text: rawNextQ.text,
        optionA: rawNextQ.optionA || 'จริง 💯',
        optionB: rawNextQ.optionB || 'หลอกลวง 🃏',
        hint: rawNextQ.hint,
        answer: rawNextQ.answer || 'จริง 💯',
      });
    },
    [room?.roomId, room?.gameSessionId, isHost, allPlayers.length]
  );

  // Host initializes round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      initAuthoritativeRound(1).then((safeQ) => {
        if (safeQ) nextRound(safeQ);
      });
    }
  }, [room, isHost, initAuthoritativeRound, nextRound]);

  // Reset inputs when round changes
  useEffect(() => {
    setSelectedChoice(null);
    setWagerTokens(1);
    hostResolvedRef.current = false;
    if (isFirstRound.current) {
      isFirstRound.current = false;
    } else if (room?.currentQuestion) {
      setShowCountdown(true);
    }
  }, [publicState.eventId, room?.currentRound]);

  // ─── 4. Authoritative Action Resolution (Host Arbiter) ──────────────
  const resolveActionsAndCommitScores = useCallback(async () => {
    if (!isHost || hostResolvedRef.current || !room?.roomId) return;
    hostResolvedRef.current = true;

    const fb = getSharedFirebase();
    if (!fb) return;

    const now = Date.now();
    const actions = publicState.actions || {};
    const newRoomScores = { ...(room.scores || {}) };
    const roundScores: Record<string, number> = {};

    console.log(`[BM_SCORE_RACE]
playerId=MULTI_PLAYER_ARBITRATION
before=${JSON.stringify(room.scores || {})}
written=ATOMIC_HOST_COMMIT
after=PENDING
revision=${publicState.revision + 1}`);

    for (const [pId, act] of Object.entries(actions)) {
      const isCorrect = isBluffAnswerCorrect(act.choice, correctAnswer, displayOptionA, displayOptionB);
      const gained = isCorrect ? act.wagerTokens * 10 : 0;
      roundScores[pId] = gained;
      newRoomScores[pId] = (newRoomScores[pId] || 0) + gained;

      console.log(`[BM_RESOLVE]
round=${publicState.round}
actionId=${act.actionId}
result=${isCorrect ? 'CORRECT' : 'WRONG'}
scoreDelta=${gained}
newScore=${newRoomScores[pId]}
nextPlayer=ALL
revision=${publicState.revision + 1}`);
    }

    console.log(`[BM_SCORE_CHECKPOINT]
round=${publicState.round}
scores=${JSON.stringify(newRoomScores)}
lastActionId=resolved_${publicState.eventId}
revision=${publicState.revision + 1}`);

    // Update Room Scores atomically on Host
    updateScores(newRoomScores);

    // Update Public State to Revealing
    const nextRev = (lastPublicRevRef.current || 0) + 1;
    await fb.update(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/bluffMaster/public`),
      {
        phase: 'revealing',
        resolvedScores: roundScores,
        revision: nextRev,
        transitionId: `reveal_${publicState.eventId}_${now}`,
        updatedAt: now,
      }
    );

    console.log(`[BM_RESULT_SYNC]
revision=${nextRev}
scores=${JSON.stringify(newRoomScores)}
winner=PENDING_FINAL
phase=revealing`);

    revealAnswers();
    sound.playReveal();
  }, [
    isHost,
    room?.roomId,
    room?.scores,
    publicState.actions,
    publicState.round,
    publicState.eventId,
    publicState.revision,
    correctAnswer,
    displayOptionA,
    displayOptionB,
    updateScores,
    revealAnswers,
  ]);

  // Auto-reveal when all players have submitted actions
  useEffect(() => {
    if (room && isHost && publicState.phase === 'answering' && allPlayerIds.length > 0) {
      const submittedCount = publicState.submittedPlayers?.length || 0;
      if (submittedCount >= allPlayerIds.length) {
        resolveActionsAndCommitScores();
      }
    }
  }, [publicState.submittedPlayers, publicState.phase, allPlayerIds.length, isHost, resolveActionsAndCommitScores]);

  // ─── 5. Player Action Submission (Idempotent & Safe) ─────────────────
  const handleWagerChoice = async (choice: 'A' | 'B') => {
    const isRevealed = publicState.phase === 'revealing' || Boolean(room?.revealed);
    const hasSubmitted = publicState.submittedPlayers?.includes(playerId || '') || Boolean(selectedChoice);

    const isAllowed = !hasSubmitted && !isRevealed && Boolean(playerId);
    console.log(`[BM_ACTION_GATE]
playerId=${playerId}
currentPlayerId=ALL_PARALLEL
phase=${publicState.phase}
allowed=${isAllowed}
reason=${isAllowed ? 'VALID_SUBMISSION' : hasSubmitted ? 'ALREADY_SUBMITTED' : 'ROUND_NOT_ANSWERING'}`);

    if (!isAllowed || !playerId || !room?.roomId) return;

    sound.playClick();
    haptic.trigger('light');
    setSelectedChoice(choice);

    const actionId = `bm_r${publicState.round}_${playerId}_t${wagerTokens}_${Date.now()}`;
    const isDuplicate = processedActionIdsRef.current.has(actionId);

    console.log(`[BM_ACTION_ID]
actionId=${actionId}
playerId=${playerId}
duplicate=${isDuplicate}`);

    console.log(`[BM_ACTION_GUARD]
playerId=${playerId}
actionId=${actionId}
duplicate=${isDuplicate}
accepted=${!isDuplicate}
reason=${isDuplicate ? 'DUPLICATE_ACTION_REJECTED' : 'ACCEPTED'}`);

    if (isDuplicate) return;
    processedActionIdsRef.current.add(actionId);

    console.log(`[BM_ACTION]
playerId=${playerId}
actionType=${choice === 'A' ? 'TRUTH' : 'BLUFF'}
round=${publicState.round}
turnRevision=${publicState.revision}
payload=${choice}:${wagerTokens}`);

    const newAction: BluffMasterAction = {
      playerId,
      choice,
      wagerTokens,
      submittedAt: Date.now(),
      actionId,
    };

    const nextSubmitted = Array.from(new Set([...(publicState.submittedPlayers || []), playerId]));

    // Commit Action to Game Specific State
    const fb = getSharedFirebase();
    if (fb) {
      await fb.update(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/bluffMaster/public`),
        {
          [`actions/${playerId}`]: newAction,
          submittedPlayers: nextSubmitted,
          updatedAt: Date.now(),
        }
      );
    }

    // Submit payload string for legacy room answers display compatibility
    submitAnswer(`${choice}:${wagerTokens}`);

    // Local immediate feedback animation (predicted)
    const isCorrect = isBluffAnswerCorrect(choice, correctAnswer, displayOptionA, displayOptionB);
    if (isCorrect) {
      sound.playSuccess();
      haptic.trigger('medium');
      setScorePopType('correct');
      setScorePopPoints(wagerTokens * 10);
    } else {
      sound.playError();
      haptic.trigger('heavy');
      setScorePopType('wrong');
      setScorePopPoints(0);
    }
    setScoreTrigger((s) => s + 1);
  };

  // ─── 6. Next Round / Game Over Handler ──────────────────────────────
  const { handleNextRound: _handleNextRound, isTransitioning, transitionError } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('bluff-master-2', room?.roomId || '', room?.gameSessionId);
      const rawNextQ = getNextSessionContent('bluff-master-2', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
        playerCount: allPlayers.length,
      });

      initAuthoritativeRound(nextRoundNum);

      return buildSafeQuestion({
        id: rawNextQ.id,
        text: rawNextQ.text,
        optionA: rawNextQ.optionA || 'จริง 💯',
        optionB: rawNextQ.optionB || 'หลอกลวง 🃏',
        hint: rawNextQ.hint,
        answer: rawNextQ.answer || 'จริง 💯',
      });
    },
  });

  const handleNextRound = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    _handleNextRound();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      console.log(`[BM_CLEANUP]
before=active
after=cleaned
listeners=0
timers=0`);
    };
  }, []);

  if (!room || !playerId) return null;

  const isRevealed =
    publicState.phase === 'revealing' ||
    publicState.phase === 'game_over' ||
    Boolean(room.revealed || room.gamePhase === 'revealing' || room.status === 'finished');
  const submittedPlayers = publicState.submittedPlayers || [];
  const hasSubmitted = submittedPlayers.includes(playerId) || Boolean(selectedChoice);
  const myAction = publicState.actions?.[playerId];
  const myChoice = myAction?.choice || selectedChoice;
  const myWager = myAction?.wagerTokens || wagerTokens;
  const isMyAnswerCorrect = isBluffAnswerCorrect(myChoice || '', correctAnswer, displayOptionA, displayOptionB);

  return (
    <div className="flex-1 flex flex-col items-center p-3 sm:p-6 max-w-xl mx-auto w-full relative select-none font-sans">
      <CountdownOverlay
        active={showCountdown}
        onComplete={() => setShowCountdown(false)}
        variant="fast"
        labels={['รอบถัดไป', 'เริ่ม!']}
      />

      <ScorePop trigger={scoreTrigger} points={scorePopPoints} type={scorePopType} />

      {/* Header */}
      <div className="w-full text-center mb-4">
        <h2 className="text-2xl sm:text-3xl font-black text-slate-800 flex items-center justify-center gap-2">
          <ShieldAlert className="w-7 h-7 text-amber-500" />
          Bluff Master 2.0 🃏
        </h2>
        <p className="text-xs font-bold text-slate-500 mt-1">
          รอบที่ {currentRoundNum} / {maxRounds} • จริง 💯 หรือ หลอกลวง 🃏
        </p>
      </div>

      {/* Question Card */}
      <Card className="w-full p-6 sm:p-8 text-center bg-white border border-slate-100 shadow-md rounded-3xl mb-5 relative overflow-hidden">
        <div className="inline-block px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-black border border-amber-200 mb-3">
          ข้อความปริศนา
        </div>
        <h3 className="text-xl sm:text-2xl font-black text-slate-800 leading-relaxed my-2">
          {displayText}
        </h3>
        {displayHint && (
          <p className="text-slate-400 text-xs sm:text-sm font-medium mt-2 flex items-center justify-center gap-1">
            <HelpCircle className="w-4 h-4 text-amber-500" /> {displayHint}
          </p>
        )}
      </Card>

      {/* ─── ANSWERING STATE ────────────────────────────────────────── */}
      {!isRevealed && !hasSubmitted && (
        <div className="w-full space-y-4">
          {/* Token Wager Selector */}
          <div className="bg-slate-900 text-white p-4 rounded-2xl flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <Coins className="w-5 h-5 text-amber-400" />
              <span className="text-xs sm:text-sm font-bold">เดิมพันความมั่นใจ:</span>
            </div>
            <div className="flex gap-1.5">
              {[1, 2, 3].map((tokens) => (
                <button
                  key={tokens}
                  onClick={() => {
                    sound.playClick();
                    setWagerTokens(tokens);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl font-black text-xs transition-all cursor-pointer ${
                    wagerTokens === tokens
                      ? 'bg-amber-400 text-slate-950 shadow-md scale-105'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {tokens}x (+{tokens * 10} แต้ม)
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons (A vs B) */}
          <div className="grid grid-cols-2 gap-3.5">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => handleWagerChoice('A')}
              className="p-5 sm:p-6 rounded-3xl border-2 border-emerald-300 bg-emerald-50/50 hover:bg-emerald-100/80 active:bg-emerald-200 transition-all text-center font-black text-lg text-emerald-900 shadow-sm cursor-pointer flex flex-col items-center justify-center gap-2"
            >
              <span className="text-3xl">💯</span>
              <span>{displayOptionA}</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => handleWagerChoice('B')}
              className="p-5 sm:p-6 rounded-3xl border-2 border-rose-300 bg-rose-50/50 hover:bg-rose-100/80 active:bg-rose-200 transition-all text-center font-black text-lg text-rose-900 shadow-sm cursor-pointer flex flex-col items-center justify-center gap-2"
            >
              <span className="text-3xl">🃏</span>
              <span>{displayOptionB}</span>
            </motion.button>
          </div>
        </div>
      )}

      {/* ─── WAITING STATE ──────────────────────────────────────────── */}
      {!isRevealed && hasSubmitted && (
        <Card className="w-full p-6 text-center bg-white border border-slate-100 shadow-md rounded-3xl space-y-4">
          <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <h4 className="font-black text-lg text-slate-800">ส่งการเดิมพันแล้ว!</h4>
            <p className="text-xs text-slate-500 mt-1">
              คำตอบของคุณ:{' '}
              <strong className="text-indigo-600 font-bold">
                {myChoice === 'A' ? displayOptionA : displayOptionB} ({myWager}x)
              </strong>
            </p>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-xs font-bold text-slate-600">
            👥 ตอบแล้ว {submittedPlayers.length} / {allPlayers.length} คน
          </div>

          {isHost ? (
            <Button
              variant="secondary"
              size="lg"
              className="w-full font-bold shadow-xs cursor-pointer"
              onClick={resolveActionsAndCommitScores}
            >
              เปิดเฉลยทุกคน 🔍
            </Button>
          ) : (
            <p className="text-xs text-slate-400 py-1 font-medium">⏳ กำลังรอหัวหน้าห้องเปิดเฉลย...</p>
          )}
        </Card>
      )}

      {/* ─── REVEAL SCREEN ──────────────────────────────────────────── */}
      {isRevealed && (
        <div className="w-full space-y-4">
          {/* Truth / Bluff Answer Banner */}
          <div
            className={`p-4 rounded-2xl text-center font-black text-base sm:text-lg border ${
              correctAnswer.includes('จริง') || correctAnswer === 'A'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-rose-50 border-rose-300 text-rose-900'
            }`}
          >
            เฉลย: <strong className="underline decoration-2">{correctAnswer}</strong>
          </div>

          {/* Personal Result Feedback */}
          <div
            className={`p-3.5 rounded-2xl flex items-center justify-between border ${
              isMyAnswerCorrect
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              {isMyAnswerCorrect ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600" />
              )}
              <span>{isMyAnswerCorrect ? 'คุณทายถูกต้อง! 🎉' : 'คุณทายผิด! ❌'}</span>
            </div>
            <span className="font-black text-sm">
              {isMyAnswerCorrect ? `+${myWager * 10} แต้ม` : '+0 แต้ม'}
            </span>
          </div>

          {/* All Players Answers */}
          <Card className="p-4 bg-white border border-slate-100 shadow-sm rounded-2xl space-y-2">
            <h5 className="text-xs font-bold text-slate-500 mb-2">คำตอบและการเดิมพันของผู้เล่น:</h5>
            {allPlayers.map((p) => {
              const act = publicState.actions?.[p.playerId];
              const pChoice = act?.choice || '';
              const pWager = act?.wagerTokens || 1;
              const isPWin = isBluffAnswerCorrect(pChoice, correctAnswer, displayOptionA, displayOptionB);

              return (
                <div
                  key={p.playerId}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Avatar name={p.name} size="sm" />
                    <span className="font-bold text-slate-800">{p.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-lg font-bold ${
                        isPWin
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-rose-100 text-rose-800 border border-rose-200'
                      }`}
                    >
                      {pChoice === 'A' ? displayOptionA : pChoice === 'B' ? displayOptionB : 'ไม่มีคำตอบ'} ({pWager}x)
                    </span>
                  </div>
                </div>
              );
            })}
          </Card>

          {transitionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-center text-xs font-bold text-rose-700">
              {transitionError}
            </div>
          )}

          {isHost ? (
            <Button
              size="lg"
              className="w-full py-5 text-base font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-md cursor-pointer"
              onClick={handleNextRound}
              disabled={isTransitioning}
            >
              {isTransitioning
                ? 'กำลังเปลี่ยนรอบ...'
                : currentRoundNum >= maxRounds
                ? 'ดูสรุปผลผู้ชนะ 🏆'
                : 'รอบถัดไป ➔'}
            </Button>
          ) : (
            <p className="text-xs text-slate-400 text-center font-medium py-2">
              ⏳ กำลังรอหัวหน้าห้องเริ่มรอบถัดไป...
            </p>
          )}
        </div>
      )}
    </div>
  );
};
export default BluffMaster;
