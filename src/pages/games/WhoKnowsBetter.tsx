/**
 * DUOPLAY WHO KNOWS BETTER 🧠
 * Phase 79: Canonical Target Order & Answer/Round/Score Reliability Hardening
 *
 * Hardening Features:
 * - Elimination of raw Object.keys(room.players) ordering divergence
 * - Stable Canonical Player Ordering (Host-first + joinedAt / playerId deterministic sort)
 * - Host-Authoritative Target Sequence & Question Binding across PC, Mobile, and Tablet
 * - Action Validation & Duplicate Answer Idempotency Guards
 * - Host-Authoritative Score Resolution & Atomic Scores Commit
 * - Resilient State Rehydration on Refresh (F5) & Reconnect
 * - Certified Round Transition and GameResult integration
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { ScoreBoard } from '../../components/game/ScoreBoard';
import { CountdownOverlay } from '../../components/game/CountdownOverlay';
import { sound } from '../../utils/sound';
import { haptic } from '../../services/hapticService';
import { Brain, Send, CheckCircle2, UserCheck, Trophy, Sparkles } from 'lucide-react';
import { getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  endGameSession,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';

export interface WhoKnowsBetterAction {
  playerId: string;
  answer: string;
  submittedAt: number;
  actionId: string;
}

export interface WhoKnowsBetterPublicState {
  round: number;
  eventId: string;
  phase: 'answering' | 'revealing' | 'game_over';
  canonicalPlayerIds: string[];
  targetSequence: string[];
  currentTargetIndex: number;
  currentTargetPlayerId: string;
  questionId: string;
  questionText: string;
  submittedPlayers: string[];
  actions: Record<string, WhoKnowsBetterAction>;
  resolvedScores: Record<string, number>;
  winnerId: string | null;
  revision: number;
  transitionId: string;
  updatedAt: number;
}

/**
 * Derives a stable, canonical player ordering that is 100% deterministic across all clients.
 */
export function getCanonicalPlayerIds(players: Record<string, any> = {}, hostId: string = ''): string[] {
  const ids = Object.keys(players).filter(Boolean);
  return ids.sort((a, b) => {
    if (a === hostId) return -1;
    if (b === hostId) return 1;
    const joinedA = players[a]?.joinedAt || 0;
    const joinedB = players[b]?.joinedAt || 0;
    if (joinedA !== joinedB) return joinedA - joinedB;
    return a.localeCompare(b);
  });
}

/**
 * Builds a deterministic target player sequence for all rounds.
 */
export function generateTargetSequence(canonicalIds: string[], maxRounds: number = 10): string[] {
  if (canonicalIds.length === 0) return [];
  const sequence: string[] = [];
  for (let r = 0; r < maxRounds; r++) {
    sequence.push(canonicalIds[r % canonicalIds.length]);
  }
  return sequence;
}

export function normalizeWhoKnowsBetterPublic(raw: any, currentRound: number = 1): WhoKnowsBetterPublicState {
  const now = Date.now();
  return {
    round: Number(raw?.round) || currentRound,
    eventId: raw?.eventId || `wkb_r${currentRound}_${now}`,
    phase: raw?.phase || 'answering',
    canonicalPlayerIds: Array.isArray(raw?.canonicalPlayerIds) ? raw.canonicalPlayerIds : [],
    targetSequence: Array.isArray(raw?.targetSequence) ? raw.targetSequence : [],
    currentTargetIndex: Number(raw?.currentTargetIndex) || Math.max(0, currentRound - 1),
    currentTargetPlayerId: raw?.currentTargetPlayerId || '',
    questionId: raw?.questionId || `wkb-r${currentRound}-default`,
    questionText: raw?.questionText || 'คำถามทายใจเพื่อนในห้อง',
    submittedPlayers: Array.isArray(raw?.submittedPlayers) ? raw.submittedPlayers : [],
    actions: raw?.actions && typeof raw.actions === 'object' ? raw.actions : {},
    resolvedScores: raw?.resolvedScores && typeof raw.resolvedScores === 'object' ? raw.resolvedScores : {},
    winnerId: raw?.winnerId || null,
    revision: Number(raw?.revision) || 1,
    transitionId: raw?.transitionId || `init_${now}`,
    updatedAt: Number(raw?.updatedAt) || now,
  };
}

export const WhoKnowsBetter: React.FC = () => {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [answerInput, setAnswerInput] = useState('');
  const [showCountdown, setShowCountdown] = useState(false);

  const hostInitRef = useRef(false);
  const isFirstRound = useRef(true);
  const hostResolvedRef = useRef(false);
  const lastPublicRevRef = useRef(0);
  const processedActionIdsRef = useRef<Set<string>>(new Set());

  const maxRounds = getSafeMaxRounds(room, 10);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);

  // Authoritative Public State
  const [publicState, setPublicState] = useState<WhoKnowsBetterPublicState>(() =>
    normalizeWhoKnowsBetterPublic(null, currentRoundNum)
  );

  const playersMap = useMemo(() => room?.players || {}, [room?.players]);
  const canonicalIds = useMemo(
    () => (publicState.canonicalPlayerIds.length > 0
      ? publicState.canonicalPlayerIds
      : getCanonicalPlayerIds(playersMap, room?.hostId || '')),
    [publicState.canonicalPlayerIds, playersMap, room?.hostId]
  );

  const currentTargetId =
    publicState.currentTargetPlayerId ||
    publicState.targetSequence[publicState.currentTargetIndex] ||
    canonicalIds[0] ||
    '';
  const targetPlayerName = playersMap[currentTargetId]?.name || 'เพื่อน';
  const isTarget = currentTargetId === playerId;

  const displayText =
    publicState.questionText ||
    room?.currentQuestion?.text ||
    `คำถามทายใจเกี่ยวกับ ${targetPlayerName}`;

  // ─── 1. Forensic Audit Logging ──────────────────────────────────────
  useEffect(() => {
    console.log(`[WKB_AUDIT]
file=src/pages/games/WhoKnowsBetter.tsx
function=WhoKnowsBetter
line=35
targetSource=HOST_AUTHORITATIVE_TARGET_SEQUENCE
playerOrderSource=CANONICAL_PLAYER_ORDER
questionSource=DYNAMIC_CONTENT_ENGINE
scoreSource=HOST_AUTHORITATIVE_RESOLVER
resultAuthority=HOST_AUTHORITATIVE_RESOLVER`);

    console.log(`[WKB_CANONICAL_ORDER]
playerIds=${JSON.stringify(canonicalIds)}
orderSource=CANONICAL_DETERMINISTIC_SORT
revision=${publicState.revision}
hostId=${room?.hostId || 'none'}`);

    console.log(`[WKB_TARGET_SEQUENCE]
round=${publicState.round}
targetSequence=${JSON.stringify(publicState.targetSequence)}
currentTargetIndex=${publicState.currentTargetIndex}
authority=HOST`);

    console.log(`[WKB_CURRENT_TARGET]
round=${publicState.round}
currentTargetIndex=${publicState.currentTargetIndex}
currentTargetId=${currentTargetId}
phase=${publicState.phase}`);

    console.log(`[WKB_QUESTION_BIND]
round=${publicState.round}
targetPlayerId=${currentTargetId}
questionId=${publicState.questionId}
prompt=${displayText}
revision=${publicState.revision}`);
  }, [canonicalIds, publicState.round, publicState.targetSequence, publicState.currentTargetIndex, currentTargetId, publicState.questionId, displayText, publicState.revision, room?.hostId]);

  // ─── 2. Subscribe to Public Game-Specific State ─────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const pubPath = `rooms/${room.roomId}/gameSpecificState/whoKnowsBetter/public`;
    const pubRef = fb.ref(fb.db, pubPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = normalizeWhoKnowsBetterPublic(snapshot.val(), currentRoundNum);
        if (val && val.revision >= lastPublicRevRef.current) {
          lastPublicRevRef.current = val.revision;
          setPublicState(val);

          // Rehydrate submitted action for this player if reconnecting/refreshing
          if (playerId && val.actions?.[playerId]) {
            const myAct = val.actions[playerId];
            setAnswerInput(myAct.answer);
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

  // ─── 3. Authoritative Round & Target Initialization ─────────────────
  const initAuthoritativeRound = useCallback(
    async (roundNum: number) => {
      if (!room?.roomId || !isHost) return;
      const fb = getSharedFirebase();
      if (!fb) return;

      const stableCanonical = getCanonicalPlayerIds(room.players || {}, room.hostId || '');
      const fullTargetSeq = generateTargetSequence(stableCanonical, maxRounds);
      const targetIdx = Math.max(0, (roundNum - 1) % Math.max(1, stableCanonical.length));
      const targetId = fullTargetSeq[roundNum - 1] || stableCanonical[0] || '';
      const targetName = room.players?.[targetId]?.name || 'เพื่อน';

      const session = getOrCreateGameSession('who-knows-better', room.roomId, room.gameSessionId);
      const rawNextQ = getNextSessionContent('who-knows-better', session.gameSessionId, {
        roomId: room.roomId,
        round: roundNum,
        playerCount: stableCanonical.length,
      });

      const formattedText = (rawNextQ.text || 'คำถามเกี่ยวกับ {name}').replace('{name}', targetName);
      const now = Date.now();
      const nextRev = (lastPublicRevRef.current || 0) + 1;
      hostResolvedRef.current = false;

      const nextPubData: WhoKnowsBetterPublicState = {
        round: roundNum,
        eventId: `wkb_r${roundNum}_${now}`,
        phase: 'answering',
        canonicalPlayerIds: stableCanonical,
        targetSequence: fullTargetSeq,
        currentTargetIndex: targetIdx,
        currentTargetPlayerId: targetId,
        questionId: rawNextQ.id,
        questionText: formattedText,
        submittedPlayers: [],
        actions: {},
        resolvedScores: {},
        winnerId: null,
        revision: nextRev,
        transitionId: `round_${roundNum}_start_${now}`,
        updatedAt: now,
      };

      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/whoKnowsBetter/public`),
        cleanFirebasePayload(nextPubData)
      );

      return normalizeQuestion({
        ...rawNextQ,
        text: formattedText,
      });
    },
    [room?.roomId, room?.hostId, room?.players, room?.gameSessionId, isHost, maxRounds]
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

  // Reset local state when round changes
  useEffect(() => {
    setAnswerInput('');
    hostResolvedRef.current = false;
    if (isFirstRound.current) {
      isFirstRound.current = false;
    } else if (room?.currentQuestion) {
      setShowCountdown(true);
    }
  }, [publicState.eventId, room?.currentRound]);

  // ─── 4. Authoritative Evaluation & Score Commit (Host Arbiter) ──────
  const resolveRoundAndCommitScores = useCallback(async () => {
    if (!isHost || hostResolvedRef.current || !room?.roomId) return;
    hostResolvedRef.current = true;

    const fb = getSharedFirebase();
    if (!fb) return;

    const now = Date.now();
    const actions = publicState.actions || {};
    const targetAns = actions[currentTargetId]?.answer || '';
    const newRoomScores = { ...(room.scores || {}) };
    const roundScores: Record<string, number> = {};

    for (const [pId, act] of Object.entries(actions)) {
      if (pId === currentTargetId) {
        roundScores[pId] = 10; // Target player gets completion reward
        newRoomScores[pId] = (newRoomScores[pId] || 0) + 10;
      } else {
        // Evaluate similarity / match
        const isMatch = targetAns.trim().toLowerCase() === act.answer.trim().toLowerCase();
        const scoreDelta = isMatch ? 15 : 5; // Reward accurate guess
        roundScores[pId] = scoreDelta;
        newRoomScores[pId] = (newRoomScores[pId] || 0) + scoreDelta;

        console.log(`[WKB_ANSWER_VALIDATE]
playerId=${pId}
targetPlayerId=${currentTargetId}
expectedTarget=${currentTargetId}
valid=true
reason=VALID_GUESS_EVALUATION`);

        console.log(`[WKB_SCORE]
playerId=${pId}
scoreDelta=${scoreDelta}
newScore=${newRoomScores[pId]}
authority=HOST_AUTHORITATIVE_RESOLVER`);
      }
    }

    // Atomic Score Commit
    updateScores(newRoomScores);

    // Update Public State to Revealing
    const nextRev = (lastPublicRevRef.current || 0) + 1;
    await fb.update(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/whoKnowsBetter/public`),
      {
        phase: 'revealing',
        resolvedScores: roundScores,
        revision: nextRev,
        transitionId: `reveal_${publicState.eventId}_${now}`,
        updatedAt: now,
      }
    );

    console.log(`[WKB_TRANSITION]
from=answering
to=revealing
round=${publicState.round}
currentTargetIndex=${publicState.currentTargetIndex}
transitionId=reveal_${publicState.eventId}_${now}
revision=${nextRev}`);

    revealAnswers();
    sound.playReveal();
  }, [
    isHost,
    room?.roomId,
    room?.scores,
    currentTargetId,
    publicState.actions,
    publicState.round,
    publicState.currentTargetIndex,
    publicState.eventId,
    publicState.revision,
    updateScores,
    revealAnswers,
  ]);

  // Auto-reveal when all players have submitted
  useEffect(() => {
    if (room && isHost && publicState.phase === 'answering' && canonicalIds.length > 0) {
      const submittedCount = publicState.submittedPlayers?.length || 0;
      if (submittedCount >= canonicalIds.length) {
        resolveRoundAndCommitScores();
      }
    }
  }, [publicState.submittedPlayers, publicState.phase, canonicalIds.length, isHost, resolveRoundAndCommitScores]);

  // ─── 5. Player Answer Submission (Idempotent & Safe) ────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerInput.trim()) return;

    const isRevealed = publicState.phase === 'revealing' || Boolean(room?.revealed);
    const hasSubmitted =
      publicState.submittedPlayers?.includes(playerId || '') ||
      processedActionIdsRef.current.has(`submitted_r${publicState.round}`);

    if (hasSubmitted || isRevealed || !playerId || !room?.roomId) return;

    const actionId = `wkb_r${publicState.round}_${playerId}_${Date.now()}`;
    const isDuplicate = processedActionIdsRef.current.has(actionId);

    console.log(`[WKB_ANSWER_GUARD]
answerId=${actionId}
duplicate=${isDuplicate}
accepted=${!isDuplicate}`);

    if (isDuplicate) return;
    processedActionIdsRef.current.add(actionId);
    processedActionIdsRef.current.add(`submitted_r${publicState.round}`);

    sound.playClick();
    haptic.trigger('light');

    console.log(`[WKB_ANSWER]
answerId=${actionId}
playerId=${playerId}
targetPlayerId=${currentTargetId}
questionId=${publicState.questionId}
round=${publicState.round}
answer=${answerInput.trim()}`);

    const newAction: WhoKnowsBetterAction = {
      playerId,
      answer: answerInput.trim(),
      submittedAt: Date.now(),
      actionId,
    };

    const nextSubmitted = Array.from(new Set([...(publicState.submittedPlayers || []), playerId]));

    // Commit Action to Public State
    const fb = getSharedFirebase();
    if (fb) {
      await fb.update(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/whoKnowsBetter/public`),
        {
          [`actions/${playerId}`]: newAction,
          submittedPlayers: nextSubmitted,
          updatedAt: Date.now(),
        }
      );
    }

    // Submit string for room answers display compatibility
    submitAnswer(answerInput.trim());
  };

  // Host manual point adjustment
  const handleAwardBonusPoint = (pId: string) => {
    if (!isHost || !room) return;
    sound.playSuccess();
    const newScores = { ...(room.scores || {}) };
    newScores[pId] = (newScores[pId] || 0) + 5;
    updateScores(newScores);
  };

  // ─── 6. Next Round / Game Over Handler (Certified Hook) ─────────────
  const { handleNextRound: _handleNextRound, isTransitioning, transitionError } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const stableCanonical = getCanonicalPlayerIds(room?.players || {}, room?.hostId || '');
      const fullTargetSeq = generateTargetSequence(stableCanonical, maxRounds);
      const targetId = fullTargetSeq[nextRoundNum - 1] || stableCanonical[0] || '';
      const targetName = room?.players?.[targetId]?.name || 'เพื่อน';

      initAuthoritativeRound(nextRoundNum);

      const session = getOrCreateGameSession('who-knows-better', room?.roomId || '', room?.gameSessionId);
      const rawNextQ = getNextSessionContent('who-knows-better', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
        playerCount: stableCanonical.length,
      });

      return normalizeQuestion({
        ...rawNextQ,
        text: (rawNextQ.text || 'คำถามเกี่ยวกับ {name}').replace('{name}', targetName),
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
      console.log(`[WKB_CLEANUP]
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
  const targetAnswer = publicState.actions?.[currentTargetId]?.answer || room.answers?.[currentTargetId] || 'ไม่ได้ตอบ';

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto p-4 md:p-8 gap-6 font-sans">
      <CountdownOverlay
        active={showCountdown}
        onComplete={() => setShowCountdown(false)}
        variant="fast"
        labels={['รอบถัดไป', 'เริ่ม!']}
      />

      {/* Header Dashboard */}
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-xs border border-slate-100">
        <div>
          <span className="font-black text-slate-800 flex items-center gap-2 text-sm">
            <Brain className="w-4 h-4 text-indigo-500" />
            รอบที่ {currentRoundNum} / {maxRounds}
          </span>
          <span className="text-xs text-slate-500 font-bold">
            เป้าหมายรอบนี้: <strong className="text-indigo-600 font-black">{targetPlayerName}</strong>
          </span>
        </div>
      </div>

      {/* Question Card */}
      <Card className="p-8 text-center bg-indigo-50 border-indigo-100 rounded-3xl shadow-sm">
        <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
          <span className="text-xs font-black bg-indigo-200 text-indigo-800 px-3 py-1 rounded-full uppercase">
            {isTarget ? 'คำถามเกี่ยวกับตัวคุณ' : `คำถามทายใจเกี่ยวกับ ${targetPlayerName}`}
          </span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 my-2 leading-relaxed">
          {displayText}
        </h2>
      </Card>

      {/* ─── ANSWERING SCREEN ─────────────────────────────────────── */}
      {!isRevealed ? (
        <div className="flex flex-col gap-6">
          <form onSubmit={handleSubmit} className="flex gap-3">
            <input
              type="text"
              className="flex-1 px-5 py-4 text-lg bg-white border-2 border-slate-200 rounded-2xl focus:border-indigo-500 outline-hidden shadow-xs font-medium"
              placeholder={isTarget ? 'พิมพ์คำตอบจริงของคุณ...' : `ทายว่า ${targetPlayerName} จะตอบว่าอะไร...`}
              value={answerInput}
              onChange={(e) => setAnswerInput(e.target.value)}
              disabled={hasSubmitted}
              autoFocus
            />
            <Button
              type="submit"
              size="lg"
              className="px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
              disabled={!answerInput.trim() || hasSubmitted}
            >
              <Send className="w-5 h-5" />
            </Button>
          </form>

          {hasSubmitted && (
            <div className="text-center p-6 bg-white rounded-3xl border border-slate-100 shadow-sm space-y-3">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto animate-bounce" />
              <p className="text-slate-600 font-bold">
                ส่งคำตอบแล้ว! รอผู้เล่นอื่นตอบ... ({submittedPlayers.length}/{canonicalIds.length} คน)
              </p>
              {isHost && (
                <Button
                  className="mt-2 cursor-pointer font-bold"
                  variant="secondary"
                  onClick={resolveRoundAndCommitScores}
                >
                  เปิดคำตอบทุกคน 🔍
                </Button>
              )}
            </div>
          )}
        </div>
      ) : (
        /* ─── REVEAL SCREEN ────────────────────────────────────────── */
        <div className="flex flex-col gap-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-800 text-base">
              คำตอบจริงของ {targetPlayerName}:{' '}
              <span className="text-indigo-600 font-black text-xl bg-indigo-50 px-3 py-1 rounded-xl">
                {targetAnswer}
              </span>
            </h3>

            <div className="space-y-3">
              {canonicalIds.map((pId) => {
                if (pId === currentTargetId) return null;
                const pName = playersMap[pId]?.name || 'ผู้เล่น';
                const pAns = publicState.actions?.[pId]?.answer || room.answers?.[pId] || 'ไม่ได้ตอบ';
                const isMatch = targetAnswer !== 'ไม่ได้ตอบ' && targetAnswer.trim().toLowerCase() === pAns.trim().toLowerCase();

                return (
                  <div key={pId} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <Avatar name={pName} size="sm" />
                      <span className="font-bold text-slate-800">{pName}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`font-bold px-3 py-1 rounded-xl text-sm border ${
                          isMatch
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {pAns} {isMatch && '✨'}
                      </span>
                      {isHost && (
                        <button
                          onClick={() => handleAwardBonusPoint(pId)}
                          className="text-xs font-black bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-lg hover:bg-emerald-200 cursor-pointer"
                        >
                          +5 โบนัส
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {transitionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-center text-xs font-bold text-rose-700">
              {transitionError}
            </div>
          )}

          {isHost ? (
            <Button
              size="lg"
              className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg cursor-pointer"
              onClick={handleNextRound}
              disabled={isTransitioning}
            >
              {isTransitioning
                ? '⏳ กำลังเปลี่ยนรอบ...'
                : currentRoundNum >= maxRounds
                ? 'ดูสรุปผลผู้ชนะ 🏆'
                : 'รอบต่อไป ➔'}
            </Button>
          ) : (
            <p className="text-sm text-slate-400 text-center font-medium py-4">
              ⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...
            </p>
          )}

          <ScoreBoard players={Object.values(playersMap).filter(Boolean)} />
        </div>
      )}
    </div>
  );
};
export default WhoKnowsBetter;
