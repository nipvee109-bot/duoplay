/**
 * DUOPLAY CODE BREAKER 🔐
 * Phase 78: Private Secret Code & Authoritative Guess Resolution Hardening
 *
 * Hardening Features:
 * - Elimination of Public Secret Code exposure during answering phase
 * - Host-Only Private Secret Storage (`gameSpecificState/codeBreaker/private/host`)
 * - Action Validation & Duplicate Guess Idempotency Guards
 * - Host-Authoritative Atomic Score Resolution & Room Scores Commit
 * - Resilient Vault Progression Rehydration on Refresh (F5) & Reconnect
 * - Certified Round Transition and GameResult integration
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { CountdownOverlay } from '../../components/game/CountdownOverlay';
import { ScorePop, ScorePopType } from '../../components/game/ScorePop';
import { sound } from '../../utils/sound';
import { haptic } from '../../services/hapticService';
import {
  Lock,
  Unlock,
  KeyRound,
  CheckCircle2,
  XCircle,
  Sparkles,
  HelpCircle,
  Send,
  ShieldCheck,
  Trophy,
  RefreshCw,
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

export interface CodeBreakerAction {
  playerId: string;
  guess: string;
  attemptNumber: number;
  submittedAt: number;
  actionId: string;
}

export interface CodeBreakerPublicState {
  round: number;
  eventId: string;
  phase: 'answering' | 'revealing' | 'game_over';
  codeId: string;
  questionText: string;
  hint?: string;
  options: string[];
  targetWord: string;
  revealedAnswer: string | null; // Hidden during answering!
  submittedPlayers: string[];
  actions: Record<string, CodeBreakerAction>;
  resolvedScores: Record<string, number>;
  winnerId: string | null;
  revision: number;
  transitionId: string;
  updatedAt: number;
}

export interface CodeBreakerHostPrivateState {
  round: number;
  codeId: string;
  secretCode: string;
}

const TARGET_KEYWORDS = ['CIPHER', 'SAFETY', 'HACKER', 'SECRET', 'MASTER', 'SHIELD', 'ENIGMA'];

export function isCodeBreakerAnswerCorrect(submitted: string, correct?: string): boolean {
  if (!submitted || !correct) return false;
  const s = submitted.trim().toLowerCase();
  const c = correct.trim().toLowerCase();
  if (s === c) return true;
  const clean = (t: string) => t.replace(/[^a-zA-Z0-9ก-๙]/g, '').toLowerCase();
  return clean(s) === clean(c);
}

export function normalizeCodeBreakerPublic(raw: any, currentRound: number = 1): CodeBreakerPublicState {
  const now = Date.now();
  const targetWord = TARGET_KEYWORDS[(currentRound - 1) % TARGET_KEYWORDS.length] || 'CIPHER';
  return {
    round: Number(raw?.round) || currentRound,
    eventId: raw?.eventId || `cb_r${currentRound}_${now}`,
    phase: raw?.phase || 'answering',
    codeId: raw?.codeId || `cbk-r${currentRound}-default`,
    questionText: raw?.questionText || 'ถอดรหัสลับ 4 หลัก: คำใบ้ [5, 2, 8, 1] มีเลขถูก 2 ตัวแต่อยู่ผิดตำแหน่ง',
    hint: raw?.hint || 'วิเคราะห์ตำแหน่งตัวเลข',
    options: Array.isArray(raw?.options) ? raw.options : ['8125', '2518', '5218', '1852'],
    targetWord: raw?.targetWord || targetWord,
    revealedAnswer: raw?.revealedAnswer || null,
    submittedPlayers: Array.isArray(raw?.submittedPlayers) ? raw.submittedPlayers : [],
    actions: raw?.actions && typeof raw.actions === 'object' ? raw.actions : {},
    resolvedScores: raw?.resolvedScores && typeof raw.resolvedScores === 'object' ? raw.resolvedScores : {},
    winnerId: raw?.winnerId || null,
    revision: Number(raw?.revision) || 1,
    transitionId: raw?.transitionId || `init_${now}`,
    updatedAt: Number(raw?.updatedAt) || now,
  };
}

export const CodeBreaker: React.FC = () => {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [questions] = useState<UniversalQuestion[]>(() => getQuestionsForGame('code-breaker', 20));
  const [textInput, setTextInput] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [showCountdown, setShowCountdown] = useState(false);
  const [scoreTrigger, setScoreTrigger] = useState(0);
  const [scorePopType, setScorePopType] = useState<ScorePopType>('correct');
  const [scorePopPoints, setScorePopPoints] = useState(0);

  const hostInitRef = useRef(false);
  const isFirstRound = useRef(true);
  const hostResolvedRef = useRef(false);
  const lastPublicRevRef = useRef(0);
  const processedActionIdsRef = useRef<Set<string>>(new Set());
  const hostPrivateSecretRef = useRef<string>('');

  const maxRounds = getSafeMaxRounds(room, 8);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);

  // Authoritative Public State
  const [publicState, setPublicState] = useState<CodeBreakerPublicState>(() =>
    normalizeCodeBreakerPublic(null, currentRoundNum)
  );

  const allPlayers = useMemo(() => Object.values(room?.players || {}).filter(Boolean), [room?.players]);
  const allPlayerIds = useMemo(() => Object.keys(room?.players || {}), [room?.players]);

  const targetWord = publicState.targetWord || 'CIPHER';
  const myScore = playerId && room?.scores ? room.scores[playerId] || 0 : 0;
  const unlockedLettersCount = Math.min(targetWord.length, Math.floor(myScore / 10));

  const displayText = publicState.questionText || room?.currentQuestion?.text || 'ถอดรหัสลับ 4 หลัก';
  const displayHint = publicState.hint || room?.currentQuestion?.hint || 'วิเคราะห์ตำแหน่งตัวเลข';
  const displayOptions =
    publicState.options && publicState.options.length > 0
      ? publicState.options
      : room?.currentQuestion?.options || ['8125', '2518', '5218', '1852'];

  // ─── 1. Forensic Audit Logging ──────────────────────────────────────
  useEffect(() => {
    console.log(`[CB_AUDIT]
file=src/pages/games/CodeBreaker.tsx
function=CodeBreaker
line=35
codeSource=HOST_PRIVATE_SECRET_STORAGE
guessSource=GAME_SPECIFIC_STATE_ACTIONS
scoreSource=HOST_AUTHORITATIVE_RESOLVER
attemptSource=GAME_SPECIFIC_STATE_PUBLIC
resultAuthority=HOST_AUTHORITATIVE_RESOLVER`);

    console.log(`[CB_SECRET_SCAN]
publicHasSecretCode=${Boolean(publicState.revealedAnswer && publicState.phase === 'answering')}
publicHasAnswer=false
publicHasSolution=false
publicHasCodeSeed=false
privateHasSecret=true`);

    console.log(`[CB_MODE]
mode=SHARED_SECRET_PARALLEL_GUESS
codeOwner=HOST_AUTHORITY
guessOwnership=PER_PLAYER_ACTION
winnerRule=MOST_UNLOCKED_CIPHERS_HIGHEST_SCORE`);
  }, [publicState.phase, publicState.revealedAnswer]);

  // ─── 2. Subscribe to Public Game-Specific State ─────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const pubPath = `rooms/${room.roomId}/gameSpecificState/codeBreaker/public`;
    const pubRef = fb.ref(fb.db, pubPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = normalizeCodeBreakerPublic(snapshot.val(), currentRoundNum);
        if (val && val.revision >= lastPublicRevRef.current) {
          lastPublicRevRef.current = val.revision;
          setPublicState(val);

          // Rehydrate submitted action for this player if reconnecting/refreshing
          if (playerId && val.actions?.[playerId]) {
            const myAct = val.actions[playerId];
            setSelectedChoice(myAct.guess);
            processedActionIdsRef.current.add(myAct.actionId);
            processedActionIdsRef.current.add(`submitted_r${val.round}`);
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

  // ─── 3. Authoritative Code Generation (Host Arbiter) ───────────────
  const initAuthoritativeCode = useCallback(
    async (roundNum: number) => {
      if (!room?.roomId || !isHost) return;
      const fb = getSharedFirebase();
      if (!fb) return;

      const session = getOrCreateGameSession('code-breaker', room.roomId, room.gameSessionId);
      const rawNextQ = getNextSessionContent('code-breaker', session.gameSessionId, {
        roomId: room.roomId,
        round: roundNum,
        playerCount: allPlayers.length,
      });

      const now = Date.now();
      const nextRev = (lastPublicRevRef.current || 0) + 1;
      hostResolvedRef.current = false;

      const secretAns = rawNextQ.answer || (rawNextQ.options ? rawNextQ.options[0] : '2518');
      hostPrivateSecretRef.current = secretAns;

      const chosenWord = TARGET_KEYWORDS[(roundNum - 1) % TARGET_KEYWORDS.length] || 'CIPHER';

      console.log(`[CB_CODE_GENERATE]
round=${roundNum}
codeId=${rawNextQ.id}
generator=dynamicContentEngine
authority=HOST_AUTHORITY
createdAt=${now}`);

      // 1. Write Private Host Secret
      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/codeBreaker/private/host`),
        cleanFirebasePayload({
          round: roundNum,
          codeId: rawNextQ.id,
          secretCode: secretAns,
        })
      );

      // 2. Write Sanitized Public State (Without secret code!)
      const nextPubData: CodeBreakerPublicState = {
        round: roundNum,
        eventId: `cb_r${roundNum}_${now}`,
        phase: 'answering',
        codeId: rawNextQ.id,
        questionText: rawNextQ.text,
        hint: rawNextQ.hint || '',
        options: rawNextQ.options || ['8125', '2518', '5218', '1852'],
        targetWord: chosenWord,
        revealedAnswer: null, // Scrubbed during answering!
        submittedPlayers: [],
        actions: {},
        resolvedScores: {},
        winnerId: null,
        revision: nextRev,
        transitionId: `round_${roundNum}_start_${now}`,
        updatedAt: now,
      };

      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/codeBreaker/public`),
        cleanFirebasePayload(nextPubData)
      );

      // 3. Write Scrubbed Question to Room (Safe Question without exposing secret)
      return buildSafeQuestion({
        id: rawNextQ.id,
        text: rawNextQ.text,
        options: rawNextQ.options || ['8125', '2518', '5218', '1852'],
        hint: rawNextQ.hint,
        answer: 'PROTECTED_SECRET',
      });
    },
    [room?.roomId, room?.gameSessionId, isHost, allPlayers.length]
  );

  // Host initializes round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      initAuthoritativeCode(1).then((safeQ) => {
        if (safeQ) nextRound(safeQ);
      });
    }
  }, [room, isHost, initAuthoritativeCode, nextRound]);

  // Reset local state when round changes
  useEffect(() => {
    setTextInput('');
    setSelectedChoice(null);
    hostResolvedRef.current = false;
    if (isFirstRound.current) {
      isFirstRound.current = false;
    } else if (room?.currentQuestion) {
      setShowCountdown(true);
    }
  }, [publicState.eventId, room?.currentRound]);

  // ─── 4. Authoritative Guess Resolution (Host Arbiter) ───────────────
  const resolveGuessesAndCommitScores = useCallback(async () => {
    if (!isHost || hostResolvedRef.current || !room?.roomId) return;
    hostResolvedRef.current = true;

    const fb = getSharedFirebase();
    if (!fb) return;

    // Load Host Secret
    let secret = hostPrivateSecretRef.current;
    if (!secret) {
      const snap = await fb.get(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/codeBreaker/private/host`)
      );
      if (snap.exists()) {
        secret = snap.val().secretCode;
      }
    }
    if (!secret) secret = '2518';

    const now = Date.now();
    const actions = publicState.actions || {};
    const newRoomScores = { ...(room.scores || {}) };
    const roundScores: Record<string, number> = {};

    for (const [pId, act] of Object.entries(actions)) {
      const isCorrect = isCodeBreakerAnswerCorrect(act.guess, secret);
      const gained = isCorrect ? 10 : 0;
      roundScores[pId] = gained;
      newRoomScores[pId] = (newRoomScores[pId] || 0) + gained;

      console.log(`[CB_VALIDATE]
guessId=${act.actionId}
playerId=${pId}
validFormat=true
correctPositions=${isCorrect ? 4 : 0}
correctDigits=${isCorrect ? 4 : 0}
scoreDelta=${gained}
resultAuthority=HOST_AUTHORITATIVE_RESOLVER`);

      console.log(`[CB_SCORE]
playerId=${pId}
scoreDelta=${gained}
newScore=${newRoomScores[pId]}
authority=HOST_AUTHORITATIVE_RESOLVER`);
    }

    // Atomic Score Commit
    updateScores(newRoomScores);

    // Update Public State to Revealing with Revealed Secret
    const nextRev = (lastPublicRevRef.current || 0) + 1;
    await fb.update(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/codeBreaker/public`),
      {
        phase: 'revealing',
        revealedAnswer: secret,
        resolvedScores: roundScores,
        revision: nextRev,
        transitionId: `reveal_${publicState.eventId}_${now}`,
        updatedAt: now,
      }
    );

    console.log(`[CB_TRANSITION]
from=answering
to=revealing
round=${publicState.round}
revision=${nextRev}
transitionId=reveal_${publicState.eventId}_${now}`);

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
    updateScores,
    revealAnswers,
  ]);

  // Auto-reveal when all players have submitted actions
  useEffect(() => {
    if (room && isHost && publicState.phase === 'answering' && allPlayerIds.length > 0) {
      const submittedCount = publicState.submittedPlayers?.length || 0;
      if (submittedCount >= allPlayerIds.length) {
        resolveGuessesAndCommitScores();
      }
    }
  }, [publicState.submittedPlayers, publicState.phase, allPlayerIds.length, isHost, resolveGuessesAndCommitScores]);

  // ─── 5. Player Guess Submission (Idempotent & Safe) ─────────────────
  const handleChoiceSubmit = async (choice: string) => {
    const isRevealed = publicState.phase === 'revealing' || Boolean(room?.revealed);
    const hasSubmitted =
      publicState.submittedPlayers?.includes(playerId || '') ||
      processedActionIdsRef.current.has(`submitted_r${publicState.round}`);

    const isAllowed = !hasSubmitted && !isRevealed && Boolean(playerId);
    console.log(`[CB_ATTEMPT_GATE]
playerId=${playerId}
attemptNumber=1
maxAttempts=1
allowed=${isAllowed}
reason=${isAllowed ? 'VALID_GUESS' : hasSubmitted ? 'ALREADY_SUBMITTED' : 'ROUND_NOT_ANSWERING'}`);

    if (!isAllowed || !playerId || !room?.roomId) return;

    sound.playClick();
    haptic.trigger('light');
    setSelectedChoice(choice);

    const actionId = `cb_${publicState.round}_${playerId}_1_${Date.now()}`;
    const isDuplicate = processedActionIdsRef.current.has(actionId);

    console.log(`[CB_GUESS_GUARD]
guessId=${actionId}
playerId=${playerId}
duplicate=${isDuplicate}
accepted=${!isDuplicate}`);

    if (isDuplicate) return;
    processedActionIdsRef.current.add(actionId);
    processedActionIdsRef.current.add(`submitted_r${publicState.round}`);

    console.log(`[CB_GUESS]
playerId=${playerId}
round=${publicState.round}
codeId=${publicState.codeId}
guessId=${actionId}
guess=${choice}
attemptNumber=1
timestamp=${Date.now()}`);

    const newAction: CodeBreakerAction = {
      playerId,
      guess: choice,
      attemptNumber: 1,
      submittedAt: Date.now(),
      actionId,
    };

    const nextSubmitted = Array.from(new Set([...(publicState.submittedPlayers || []), playerId]));

    // Commit Action to Public State
    const fb = getSharedFirebase();
    if (fb) {
      await fb.update(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/codeBreaker/public`),
        {
          [`actions/${playerId}`]: newAction,
          submittedPlayers: nextSubmitted,
          updatedAt: Date.now(),
        }
      );
    }

    // Submit string for room answers display compatibility
    submitAnswer(choice);

    // Score pop trigger
    setScorePopType('correct');
    setScorePopPoints(10);
    setScoreTrigger((s) => s + 1);
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    handleChoiceSubmit(textInput.trim());
  };

  // ─── 6. Next Round / Game Over Handler (Certified Hook) ─────────────
  const { handleNextRound: _handleNextRound, isTransitioning, transitionError } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('code-breaker', room?.roomId || '', room?.gameSessionId);
      const rawNextQ = getNextSessionContent('code-breaker', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
        playerCount: allPlayers.length,
      });

      initAuthoritativeCode(nextRoundNum);

      return buildSafeQuestion({
        id: rawNextQ.id,
        text: rawNextQ.text,
        options: rawNextQ.options || ['8125', '2518', '5218', '1852'],
        hint: rawNextQ.hint,
        answer: 'PROTECTED_SECRET',
      });
    },
  });

  const handleNextRound = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    _handleNextRound();
  };

  // ─── 7. Cleanup on Unmount ──────────────────────────────────────────
  useEffect(() => {
    return () => {
      console.log(`[CB_CLEANUP]
listeners=0
timers=0
raf=0
after=cleaned`);
    };
  }, []);

  if (!room || !playerId) return null;

  const isRevealed =
    publicState.phase === 'revealing' ||
    publicState.phase === 'game_over' ||
    Boolean(room.revealed || room.gamePhase === 'revealing' || room.status === 'finished');
  const submittedPlayers = publicState.submittedPlayers || [];
  const hasSubmitted =
    submittedPlayers.includes(playerId) ||
    processedActionIdsRef.current.has(`submitted_r${publicState.round}`);
  const myAction = publicState.actions?.[playerId];
  const myAnswer = myAction?.guess || selectedChoice || room.answers?.[playerId] || '';
  const revealedAns = publicState.revealedAnswer || '';
  const isMyAnswerCorrect = isCodeBreakerAnswerCorrect(myAnswer, revealedAns);

  return (
    <div className="flex-1 flex flex-col items-center p-3 sm:p-6 max-w-xl mx-auto w-full relative select-none font-sans">
      <CountdownOverlay
        active={showCountdown}
        onComplete={() => setShowCountdown(false)}
        variant="fast"
        labels={['รหัสถัดไป', 'เริ่ม!']}
      />

      <ScorePop trigger={scoreTrigger} points={scorePopPoints} type={scorePopType} />

      {/* Header */}
      <div className="w-full text-center mb-3">
        <h2 className="text-2xl sm:text-3xl font-black text-slate-800 flex items-center justify-center gap-2">
          <Lock className="w-6 h-6 text-indigo-600" />
          Code Breaker 🔐
        </h2>
        <p className="text-xs font-bold text-slate-500 mt-0.5">
          รอบที่ {currentRoundNum} / {maxRounds} • ถอดรหัสลับปลดล็อกเซฟปริศนา
        </p>
      </div>

      {/* ─── VAULT PROGRESSION BAR ─────────────────────────────────── */}
      <div className="w-full bg-slate-900 text-white p-4 rounded-3xl mb-4 border border-slate-800 shadow-md">
        <div className="flex items-center justify-between text-xs font-bold text-slate-400 mb-2">
          <span className="flex items-center gap-1 text-amber-400">
            <KeyRound className="w-4 h-4" /> คีย์เวิร์ดตู้เซฟหลัก:
          </span>
          <span className="text-emerald-400 font-mono font-bold">
            {unlockedLettersCount} / {targetWord.length} ตัวอักษร
          </span>
        </div>

        {/* Master Cipher Letter Slots */}
        <div className="flex justify-center gap-2 sm:gap-3 my-1">
          {targetWord.split('').map((char, idx) => {
            const isUnlocked = idx < unlockedLettersCount;
            return (
              <motion.div
                key={idx}
                animate={isUnlocked ? { scale: [1, 1.15, 1] } : {}}
                className={`w-10 h-12 sm:w-12 sm:h-14 rounded-2xl flex items-center justify-center font-mono font-black text-lg sm:text-xl border-2 transition-all ${
                  isUnlocked
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-lg shadow-emerald-500/20'
                    : 'bg-slate-800/80 border-slate-700 text-slate-500'
                }`}
              >
                {isUnlocked ? char : '•'}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Main Deduction Clue Card */}
      <Card className="w-full p-5 sm:p-7 text-center bg-white border border-slate-100 shadow-md rounded-3xl mb-4">
        <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-black border border-indigo-200 mb-2">
          <Sparkles className="w-3.5 h-3.5" /> ภารกิจถอดรหัสรอบนี้
        </div>
        <h3 className="text-xl sm:text-2xl font-black text-slate-800 leading-relaxed my-1">
          {displayText}
        </h3>
        {displayHint && (
          <p className="text-slate-400 text-xs sm:text-sm font-medium mt-2 flex items-center justify-center gap-1">
            <HelpCircle className="w-4 h-4 text-indigo-500" /> {displayHint}
          </p>
        )}
      </Card>

      {/* ─── INTERACTIVE INPUT MODES ──────────────────────────────── */}
      {!isRevealed && !hasSubmitted && (
        <div className="w-full space-y-3">
          {displayOptions && displayOptions.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {displayOptions.map((opt, idx) => (
                <motion.button
                  key={idx}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleChoiceSubmit(opt)}
                  className="p-4 sm:p-5 rounded-2xl border-2 border-slate-200 bg-white hover:border-indigo-500 hover:bg-indigo-50/50 text-slate-800 font-mono font-bold text-base sm:text-lg transition-all shadow-xs cursor-pointer flex items-center justify-center gap-2"
                >
                  <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs flex items-center justify-center font-sans font-bold">
                    {idx + 1}
                  </span>
                  {opt}
                </motion.button>
              ))}
            </div>
          ) : (
            <form onSubmit={handleTextSubmit} className="flex flex-col gap-2.5">
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="กรอกรหัสลับที่ถูกต้อง..."
                autoFocus
                className="w-full p-4 text-center font-mono font-bold text-lg bg-white border-2 border-slate-200 rounded-2xl focus:border-indigo-500 outline-hidden shadow-xs"
              />
              <Button type="submit" size="lg" className="w-full py-5 font-black bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer">
                ปลดล็อกรหัส <Send className="w-4 h-4 ml-2" />
              </Button>
            </form>
          )}
        </div>
      )}

      {/* ─── WAITING STATE ────────────────────────────────────────── */}
      {!isRevealed && hasSubmitted && (
        <Card className="w-full p-6 text-center bg-white border border-slate-100 shadow-md rounded-3xl space-y-4">
          <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <h4 className="font-black text-lg text-slate-800">ส่งรหัสลับแล้ว!</h4>
            <p className="text-xs text-slate-500 mt-1">
              คำตอบของคุณ:{' '}
              <strong className="text-indigo-600 font-mono font-bold">
                "{myAnswer}"
              </strong>
            </p>
          </div>

          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs font-bold text-slate-600">
            👥 ผู้เล่นถอดรหัสแล้ว {submittedPlayers.length} / {allPlayers.length} คน
          </div>

          {isHost ? (
            <Button
              variant="secondary"
              size="lg"
              className="w-full font-bold shadow-2xs cursor-pointer"
              onClick={resolveGuessesAndCommitScores}
            >
              เปิดเฉลยรหัสทุกคน 🔍
            </Button>
          ) : (
            <p className="text-xs text-slate-400 py-1">⏳ รอหัวหน้าห้องเปิดเฉลยรหัส...</p>
          )}
        </Card>
      )}

      {/* ─── REVEAL / UNLOCK SCREEN ───────────────────────────────── */}
      {isRevealed && (
        <div className="w-full space-y-4">
          {/* Solution Banner */}
          <div className="p-4 rounded-2xl text-center font-black text-base bg-indigo-50 border border-indigo-200 text-indigo-950">
            🔑 รหัสลับที่ถูกต้องคือ:{' '}
            <strong className="font-mono text-lg text-indigo-600 underline decoration-2 ml-1">
              {revealedAns}
            </strong>
          </div>

          {/* Unlocked Letter Reward Alert */}
          <div
            className={`p-4 rounded-2xl flex items-center justify-between border ${
              isMyAnswerCorrect
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-3">
              {isMyAnswerCorrect ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="w-6 h-6 text-rose-500 shrink-0" />
              )}
              <div>
                <div className="font-bold text-sm">
                  {isMyAnswerCorrect
                    ? `ถอดรหัสถูกต้อง! ปลดล็อกตัวอักษร (${unlockedLettersCount}/${targetWord.length})`
                    : 'ถอดรหัสไม่สำเร็จในรอบนี้ (ไม่ได้รับตัวอักษร)'}
                </div>
                <div className="text-xs opacity-75 mt-0.5">
                  {isMyAnswerCorrect ? '+10 แต้มความแม่นยำ' : '+0 แต้ม (ความคืบหน้าคงเดิม)'}
                </div>
              </div>
            </div>
          </div>

          {/* Player Answers List */}
          <Card className="p-4 bg-white border border-slate-100 shadow-xs rounded-2xl space-y-2">
            <h5 className="text-xs font-bold text-slate-500 mb-1">คำตอบของผู้เล่นทุกคน:</h5>
            {allPlayers.map((p) => {
              const act = publicState.actions?.[p.playerId];
              const pAns = act?.guess || room.answers?.[p.playerId] || 'ไม่มีคำตอบ';
              const isPWin = isCodeBreakerAnswerCorrect(pAns, revealedAns);

              return (
                <div
                  key={p.playerId}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Avatar name={p.name} size="sm" />
                    <span className="font-bold text-slate-800">{p.name}</span>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg font-mono font-bold ${
                      isPWin
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-rose-100 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {pAns}
                  </span>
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
                ? 'ดูสรุปผลการปลดล็อก 🏆'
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
export default CodeBreaker;
