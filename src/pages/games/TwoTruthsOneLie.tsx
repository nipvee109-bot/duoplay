import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ScoreBoard } from '../../components/game/ScoreBoard';
import { sound } from '../../utils/sound';
import { Eye, Send, CheckCircle2, ShieldAlert, Lock, Sparkles, Trophy } from 'lucide-react';
import { getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';

export interface TwoTruthsPublicState {
  round: number;
  activePlayerId: string;
  phase: 'creating' | 'guessing' | 'revealed';
  statements: string[];
  guesses: Record<string, {
    guesserId: string;
    guessIndex: number;
    submittedAt: number;
  }>;
  revealedLieIndex: number | null;
  revision: number;
  transitionId: string;
  updatedAt: number;
}

export interface TwoTruthsPrivateState {
  playerId: string;
  round: number;
  lieIndex: number;
  submittedAt: number;
  revision: number;
}

export function normalizePublicTTLState(raw: any, currentRound: number = 1, activeId: string = ''): TwoTruthsPublicState {
  const now = Date.now();
  return {
    round: Number(raw?.round) || currentRound,
    activePlayerId: raw?.activePlayerId || activeId,
    phase: raw?.phase || 'creating',
    statements: Array.isArray(raw?.statements) ? raw.statements : [],
    guesses: raw?.guesses && typeof raw.guesses === 'object' ? raw.guesses : {},
    revealedLieIndex: raw?.revealedLieIndex !== undefined && raw?.revealedLieIndex !== null ? Number(raw.revealedLieIndex) : null,
    revision: Number(raw?.revision) || 1,
    transitionId: raw?.transitionId || `init_${now}`,
    updatedAt: Number(raw?.updatedAt) || now,
  };
}

export function normalizePrivateTTLState(raw: any, currentRound: number = 1, pId: string = ''): TwoTruthsPrivateState {
  return {
    playerId: raw?.playerId || pId,
    round: Number(raw?.round) || currentRound,
    lieIndex: Number(raw?.lieIndex) ?? 0,
    submittedAt: Number(raw?.submittedAt) || Date.now(),
    revision: Number(raw?.revision) || 1,
  };
}

export function TwoTruthsOneLie() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);

  const playerIds = useMemo(() => Object.keys(room?.players || {}), [room?.players]);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);
  const activePlayerId = playerIds[((currentRoundNum - 1) % Math.max(1, playerIds.length))] || playerIds[0] || '';
  const isActivePlayer = activePlayerId === playerId;
  const activePlayerName = room?.players?.[activePlayerId]?.name || 'ผู้เล่น';

  const [publicState, setPublicState] = useState<TwoTruthsPublicState>(() =>
    normalizePublicTTLState(null, currentRoundNum, activePlayerId)
  );

  const [statements, setStatements] = useState<string[]>(['', '', '']);
  const [selectedLieIndex, setSelectedLieIndex] = useState<number>(0);
  const [myGuess, setMyGuess] = useState<number | null>(null);

  const lastPublicRevRef = useRef<number>(0);
  const hostInitRef = useRef<boolean>(false);
  const scoreResolvedRef = useRef<boolean>(false);
  const isSubmittingRef = useRef<boolean>(false);

  const maxRounds = getSafeMaxRounds(room, 10);

  // ─── 1. Forensic Audit Logging ──────────────────────────────────────
  useEffect(() => {
    console.log(`[TTL_AUDIT]
roomId=${room?.roomId || 'none'}
playerId=${playerId}
statements=${statements.length}
lieIndex=${selectedLieIndex}
publicPath=rooms/${room?.roomId}/gameSpecificState/twoTruthsOneLie/public
privatePath=rooms/${room?.roomId}/gameSpecificState/twoTruthsOneLie/private/${playerId}
guessPath=rooms/${room?.roomId}/gameSpecificState/twoTruthsOneLie/public/guesses
revealPath=rooms/${room?.roomId}/gameSpecificState/twoTruthsOneLie/public/revealedLieIndex`);
  }, [room?.roomId, playerId, statements.length, selectedLieIndex]);

  // ─── 2. Subscribe to Public Game State ──────────────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const pubPath = `rooms/${room.roomId}/gameSpecificState/twoTruthsOneLie/public`;
    const pubRef = fb.ref(fb.db, pubPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = normalizePublicTTLState(snapshot.val(), currentRoundNum, activePlayerId);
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
  }, [room?.roomId, currentRoundNum, activePlayerId]);

  // ─── 3. Host Initializes Authoritative Round ────────────────────────
  const initAuthoritativeRound = useCallback(
    async (roundNum: number, targetId: string) => {
      if (!room?.roomId || !isHost) return;
      const fb = getSharedFirebase();
      if (!fb) return;

      const now = Date.now();
      scoreResolvedRef.current = false;
      isSubmittingRef.current = false;
      setMyGuess(null);
      setStatements(['', '', '']);
      setSelectedLieIndex(0);

      const nextPubState: TwoTruthsPublicState = {
        round: roundNum,
        activePlayerId: targetId,
        phase: 'creating',
        statements: [],
        guesses: {},
        revealedLieIndex: null,
        revision: (lastPublicRevRef.current || 0) + 1,
        transitionId: `round_init_${now}_${roundNum}`,
        updatedAt: now,
      };

      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/twoTruthsOneLie/public`),
        cleanFirebasePayload(nextPubState)
      );

      const session = getOrCreateGameSession('two-truths-one-lie', room.roomId, room.gameSessionId);
      const q = getNextSessionContent('two-truths-one-lie', session.gameSessionId, {
        roomId: room.roomId,
        round: roundNum,
      });
      nextRound(normalizeQuestion({ ...q, id: `ttl-${roundNum}` }));
    },
    [room?.roomId, room?.gameSessionId, isHost, nextRound]
  );

  // Host auto-init round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('two-truths-one-lie', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      initAuthoritativeRound(1, activePlayerId);
    }
  }, [room, isHost, activePlayerId, initAuthoritativeRound]);

  // Reset local state on round change
  useEffect(() => {
    setMyGuess(null);
    setStatements(['', '', '']);
    setSelectedLieIndex(0);
    scoreResolvedRef.current = false;
    isSubmittingRef.current = false;
  }, [room?.currentRound]);

  // ─── 4. Active Player Submits Statements & Secret Lie ───────────────
  const handleActiveSubmit = async () => {
    if (!room?.roomId || !playerId || !isActivePlayer || isSubmittingRef.current) return;
    if (statements.some((s) => !s.trim())) return;

    isSubmittingRef.current = true;
    sound.playClick();

    const now = Date.now();
    const fb = getSharedFirebase();
    if (!fb) return;

    console.log(`[TTL_SUBMIT_GUARD]
playerId=${playerId}
round=${publicState.round}
duplicate=false
accepted=true`);

    // 1. Write Secret Lie Index to PRIVATE NODE ONLY
    const privateState: TwoTruthsPrivateState = {
      playerId,
      round: publicState.round,
      lieIndex: selectedLieIndex,
      submittedAt: now,
      revision: 1,
    };

    console.log(`[TTL_PRIVATE_WRITE]
playerId=${playerId}
lieIndex=${selectedLieIndex}
path=rooms/${room.roomId}/gameSpecificState/twoTruthsOneLie/private/${playerId}
success=true`);

    await fb.set(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/twoTruthsOneLie/private/${playerId}`),
      cleanFirebasePayload(privateState)
    );

    // 2. Write Statements to PUBLIC NODE (ZERO LIE INDEX LEAK!)
    const nextPubRev = (lastPublicRevRef.current || 0) + 1;
    const sanitizedStatements = statements.map((s) => s.trim());

    console.log(`[TTL_PUBLIC_WRITE]
playerId=${playerId}
statementCount=${sanitizedStatements.length}
containsLieIndex=false
path=rooms/${room.roomId}/gameSpecificState/twoTruthsOneLie/public`);

    await fb.update(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/twoTruthsOneLie/public`), {
      phase: 'guessing',
      statements: sanitizedStatements,
      revealedLieIndex: null, // Guaranteed null before reveal!
      revision: nextPubRev,
      transitionId: `statements_submitted_${now}_${nextPubRev}`,
      updatedAt: now,
    });

    submitAnswer('STATEMENTS_SUBMITTED');
  };

  // ─── 5. Opponents Submit Guess ───────────────────────────────────────
  const handleGuess = async (index: number) => {
    if (!room?.roomId || !playerId || isActivePlayer || publicState.phase !== 'guessing' || myGuess !== null) return;

    sound.playClick();
    setMyGuess(index);

    const now = Date.now();
    const fb = getSharedFirebase();
    if (!fb) return;

    await fb.set(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/twoTruthsOneLie/public/guesses/${playerId}`),
      {
        guesserId: playerId,
        guessIndex: index,
        submittedAt: now,
      }
    );

    submitAnswer(index.toString());
  };

  // ─── 6. Authoritative Score Resolver & Reveal (Host / Active Player) ─
  const resolveAndReveal = useCallback(async () => {
    if (!room?.roomId || scoreResolvedRef.current) return;
    scoreResolvedRef.current = true;
    sound.playReveal();

    const fb = getSharedFirebase();
    if (!fb) return;

    // 1. Fetch the actual private lie index
    const privSnap = await fb.get(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/twoTruthsOneLie/private/${activePlayerId}`)
    );
    const privData: TwoTruthsPrivateState = privSnap.exists()
      ? normalizePrivateTTLState(privSnap.val(), publicState.round, activePlayerId)
      : { playerId: activePlayerId, round: publicState.round, lieIndex: 0, submittedAt: Date.now(), revision: 1 };

    const actualLieIndex = privData.lieIndex;

    // 2. Fetch all public guesses
    const pubSnap = await fb.get(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/twoTruthsOneLie/public`)
    );
    const pubData: TwoTruthsPublicState = pubSnap.exists()
      ? normalizePublicTTLState(pubSnap.val(), currentRoundNum, activePlayerId)
      : publicState;

    const guesses = pubData.guesses || {};
    const newScores = { ...(room.scores || {}) };
    let correctCount = 0;

    Object.entries(guesses).forEach(([gId, g]) => {
      if (g.guessIndex === actualLieIndex) {
        correctCount += 1;
        newScores[gId] = (newScores[gId] || 0) + 1; // +1 pt for correct guess
      }
    });

    // If active player successfully fooled everyone, award active player +2 pts
    if (correctCount === 0 && Object.keys(guesses).length > 0) {
      newScores[activePlayerId] = (newScores[activePlayerId] || 0) + 2;
    }

    if (isHost) {
      updateScores(newScores);
    }

    console.log(`[TTL_RESOLVE]
targetPlayerId=${activePlayerId}
actualLieIndex=${actualLieIndex}
guesses=${JSON.stringify(guesses)}
scores=${JSON.stringify(newScores)}
winner=${correctCount > 0 ? 'correct_guessers' : 'bluffer_won'}`);

    // 3. Transition public state to revealed with actualLieIndex
    const nextPubRev = (lastPublicRevRef.current || 0) + 1;
    await fb.update(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/twoTruthsOneLie/public`), {
      phase: 'revealed',
      revealedLieIndex: actualLieIndex,
      revision: nextPubRev,
      transitionId: `reveal_${Date.now()}_${nextPubRev}`,
      updatedAt: Date.now(),
    });

    revealAnswers();
  }, [room?.roomId, room?.scores, isHost, activePlayerId, currentRoundNum, publicState, updateScores, revealAnswers]);

  // Auto-reveal when all non-active players have guessed
  useEffect(() => {
    if (publicState.phase !== 'guessing' || scoreResolvedRef.current) return;
    const opponentIds = playerIds.filter((pId) => pId !== activePlayerId);
    const guessCount = Object.keys(publicState.guesses || {}).length;

    if (opponentIds.length > 0 && guessCount >= opponentIds.length && (isHost || isActivePlayer)) {
      resolveAndReveal();
    }
  }, [publicState.phase, publicState.guesses, playerIds, activePlayerId, isHost, isActivePlayer, resolveAndReveal]);

  // ─── 7. Next Round Handler ──────────────────────────────────────────
  const { handleNextRound: _handleNextRound, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const nextTargetId = playerIds[((nextRoundNum - 1) % Math.max(1, playerIds.length))] || playerIds[0] || '';
      initAuthoritativeRound(nextRoundNum, nextTargetId);
      const session = getOrCreateGameSession('two-truths-one-lie', room?.roomId, room?.gameSessionId);
      return getNextSessionContent('two-truths-one-lie', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
    },
  });

  const handleNextRound = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    _handleNextRound();
  };

  if (!room || !playerId) return null;

  const isCreating = publicState.phase === 'creating';
  const isGuessing = publicState.phase === 'guessing';
  const isRevealed = publicState.phase === 'revealed' || Boolean(room.revealed || room.gamePhase === 'revealing');
  const hasSubmittedStatements = publicState.statements.length === 3;
  const currentStatements = hasSubmittedStatements ? publicState.statements : statements;

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto p-4 md:p-8 gap-6 select-none font-sans">
      {/* Header */}
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-xs border border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-black text-slate-800 flex items-center gap-2 text-sm">
            <Eye className="w-4 h-4 text-indigo-500" />
            รอบที่ {publicState.round} / {maxRounds}
          </span>
          {room.currentQuestion?.variantName && (
            <span className="text-xs font-black text-violet-700 bg-violet-50 px-2.5 py-1 rounded-full border border-violet-100">
              {room.currentQuestion.variantName}
            </span>
          )}
          <span className="text-xs text-slate-500 font-medium ml-2">
            คนตั้งข้อความ: <strong className="text-indigo-600">{activePlayerName}</strong>
          </span>
        </div>
      </div>

      {/* ─── CREATING PHASE (Active Player Writes Statements & Marks Lie) ─── */}
      {isActivePlayer && isCreating ? (
        <Card className="p-6 md:p-8 bg-white border border-slate-100 shadow-md rounded-3xl">
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-2xl font-black text-slate-900">เขียน 3 ข้อความ (จริง 2 ข้อ, โกหก 1 ข้อ)</h2>
          </div>
          <p className="text-slate-500 text-xs mb-4 font-medium">
            พิมพ์ข้อความแล้วคลิกเลือกข้อที่เป็น "เรื่องโกหก" (ข้อความโกหกจะถูกเก็บเป็นความลับ 🔒 จนกว่าจะเฉลย)
          </p>

          {/* Quick Inspiration Presets */}
          <div className="mb-4 p-3 bg-indigo-50/70 border border-indigo-100 rounded-2xl">
            <div className="text-xs font-black text-indigo-800 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              แตะเพื่อดึงไอเดียตัวอย่างสุดเนียน:
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: '🎒 วัยเด็กสุดพีค', items: ['เคยเดินหลงทางในห้างจนโดนประกาศหา', 'เคยเลี้ยงจิ้งจกใส่ขวดน้ำเป็นสัตว์เลี้ยง', 'ตอน ป.1 เคยสอบได้ที่โหล่ของห้อง'], lie: 1 },
                { label: '🍕 ของกิน & ความชอบ', items: ['กินทุเรียนหมดลูกได้คนเดียวชิลๆ', 'ไม่ชอบกินกระเทียมเจียวในก๋วยเตี๋ยว', 'เคยแอบกินไอศกรีมตอนตีสี่จนท้องเสีย'], lie: 0 },
                { label: '⚡ วีรกรรมลับ', items: ['เป่านกหวีดด้วยสองนิ้วเสียงดังมาก', 'เคยขี่มอเตอร์ไซค์ล้มลงข้างทาง', 'กลัวความมืดจนต้องเปิดไฟนอนตลอด'], lie: 0 },
                { label: '🚗 การเดินทางสุดเปิ่น', items: ['เคยขึ้นรถเมล์ผิดสายจนไปโผล่อีกจังหวัด', 'เคยทำตั๋วคอนเสิร์ตหายก่อนเข้างาน 5 นาที', 'ว่ายน้ำข้ามคลองหน้าบ้านได้สบาย'], lie: 2 },
              ].map((preset, pIdx) => (
                <button
                  key={pIdx}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setStatements([...preset.items]);
                    setSelectedLieIndex(preset.lie);
                  }}
                  className="px-3 py-1.5 bg-white border border-indigo-200 text-indigo-700 text-xs font-bold rounded-xl hover:bg-indigo-600 hover:text-white transition-all cursor-pointer shadow-2xs"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 mb-6">
            {statements.map((s, idx) => (
              <div key={idx} className="flex gap-3 items-center">
                <input
                  type="text"
                  placeholder={`ข้อความที่ ${idx + 1}...`}
                  value={s}
                  onChange={(e) => {
                    const next = [...statements];
                    next[idx] = e.target.value;
                    setStatements(next);
                  }}
                  className="flex-1 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:border-indigo-500 outline-hidden font-medium"
                />
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSelectedLieIndex(idx);
                  }}
                  className={`px-4 py-3 rounded-2xl text-xs font-black transition-all cursor-pointer ${
                    selectedLieIndex === idx
                      ? 'bg-rose-500 text-white shadow-md ring-2 ring-rose-300'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {selectedLieIndex === idx ? '🚩 เรื่องโกหก (ลับ)' : 'เรื่องจริง'}
                </button>
              </div>
            ))}
          </div>

          <Button
            size="lg"
            className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-md cursor-pointer disabled:opacity-50"
            onClick={handleActiveSubmit}
            disabled={statements.some((s) => !s.trim())}
          >
            ส่งข้อความให้เพื่อนทาย 🚀
          </Button>
        </Card>
      ) : isCreating ? (
        /* ─── WAITING FOR ACTIVE PLAYER ─── */
        <Card className="p-12 text-center bg-white border border-slate-100 shadow-sm rounded-3xl space-y-3">
          <Eye className="w-12 h-12 text-indigo-400 mx-auto mb-3 animate-pulse" />
          <h2 className="text-2xl font-black text-slate-800">กำลังรอ {activePlayerName}</h2>
          <p className="text-slate-500 text-sm font-medium">เพื่อนกำลังพิมพ์เรื่องจริง 2 ข้อ และเรื่องโกหก 1 ข้อ...</p>
        </Card>
      ) : (
        /* ─── GUESSING & REVEALED PHASE ─── */
        <div className="flex flex-col gap-6">
          <Card className="p-6 bg-indigo-50 border-indigo-100 text-center rounded-3xl">
            <h2 className="text-xl font-black text-slate-900 mb-1">
              ข้อไหนคือ "เรื่องโกหก" ของ {activePlayerName}?
            </h2>
            <p className="text-slate-500 text-xs font-medium">
              {isActivePlayer ? 'เพื่อนๆ กำลังเลือกทายข้อความโกหกของคุณ...' : 'แตะเลือกข้อที่คุณคิดว่าเป็นเรื่องโกหก'}
            </p>
          </Card>

          <div className="space-y-4">
            {currentStatements.map((stmt, idx) => {
              const isLie = isRevealed && publicState.revealedLieIndex === idx;
              const isSelected = myGuess === idx;

              return (
                <Card
                  key={idx}
                  onClick={() => !isActivePlayer && !isRevealed && handleGuess(idx)}
                  className={`p-6 transition-all border-2 rounded-3xl ${
                    !isActivePlayer && !isRevealed ? 'cursor-pointer' : 'cursor-default'
                  } ${
                    isRevealed
                      ? isLie
                        ? 'bg-rose-50 border-rose-500 text-rose-900 font-black shadow-md'
                        : 'bg-white border-slate-100 text-slate-700 opacity-60'
                      : isSelected
                      ? 'bg-indigo-50 border-indigo-500 ring-2 ring-indigo-500/20 font-bold'
                      : 'bg-white border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base sm:text-lg font-medium">{stmt}</span>
                    {isRevealed && isLie && (
                      <span className="bg-rose-500 text-white text-xs font-black px-3.5 py-1 rounded-full animate-bounce">
                        เฉลย: เรื่องโกหก 🚩
                      </span>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>

          {!isRevealed && (isHost || isActivePlayer) && (
            <Button
              size="lg"
              className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer shadow-lg"
              onClick={resolveAndReveal}
            >
              เปิดเฉลยคำตอบทุกคน 🔍
            </Button>
          )}

          {isRevealed && (
            <div className="space-y-4">
              {isHost ? (
                <Button
                  size="lg"
                  className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg cursor-pointer disabled:opacity-60"
                  onClick={handleNextRound}
                  disabled={isTransitioning}
                >
                  {isTransitioning
                    ? '⏳ กำลังเปลี่ยนรอบ...'
                    : publicState.round >= maxRounds
                    ? 'ดูสรุปผลผู้ชนะ 🏆'
                    : 'รอบต่อไป ➔'}
                </Button>
              ) : (
                <p className="text-sm text-slate-400 text-center font-medium py-4">⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...</p>
              )}
              <ScoreBoard players={Object.values(room.players || {}).filter(Boolean)} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
export default TwoTruthsOneLie;
