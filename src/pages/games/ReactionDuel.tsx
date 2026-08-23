import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { Zap, Trophy, RotateCcw, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';

export interface ReactionPlayerInput {
  inputId: string;
  playerId: string;
  rawInputTimestamp: number;
  reactionMs: number;
  isFalseStart: boolean;
  submittedAt: number;
}

export interface ReactionRankingItem {
  playerId: string;
  playerName: string;
  reactionMs: number;
  isFalseStart: boolean;
  rank: number;
}

export interface ReactionDuelSyncState {
  round: number;
  eventId: string;
  phase: 'ready' | 'green' | 'result';
  roundStartedAt: number;
  greenLightAt: number;
  falseStartThreshold: number;
  randomDelayMs: number;
  winnerId: string | null;
  winnerReactionMs: number | null;
  inputs: Record<string, ReactionPlayerInput>;
  rankings: ReactionRankingItem[];
  revision: number;
  transitionId: string;
  updatedAt: number;
}

export function normalizeReactionSyncState(raw: any, currentRound: number = 1): ReactionDuelSyncState {
  const now = Date.now();
  const defDelay = 2500;
  const defGreen = now + defDelay;
  return {
    round: Number(raw?.round) || currentRound,
    eventId: raw?.eventId || `reaction_${currentRound}_1_${defGreen}`,
    phase: raw?.phase || 'ready',
    roundStartedAt: Number(raw?.roundStartedAt) || now,
    greenLightAt: Number(raw?.greenLightAt) || defGreen,
    falseStartThreshold: Number(raw?.falseStartThreshold) || (defGreen - 30),
    randomDelayMs: Number(raw?.randomDelayMs) || defDelay,
    winnerId: raw?.winnerId || null,
    winnerReactionMs: raw?.winnerReactionMs !== undefined ? Number(raw.winnerReactionMs) : null,
    inputs: raw?.inputs || {},
    rankings: Array.isArray(raw?.rankings) ? raw.rankings : [],
    revision: Number(raw?.revision) || 1,
    transitionId: raw?.transitionId || `init_${now}`,
    updatedAt: Number(raw?.updatedAt) || now,
  };
}

export function ReactionDuel() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const finishGame = useRoomStore((state) => state.finishGame);
  const nextRound = useRoomStore((state) => state.nextRound);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [syncState, setSyncState] = useState<ReactionDuelSyncState>(() =>
    normalizeReactionSyncState(null, room?.currentRound || 1)
  );

  const [localInputState, setLocalInputState] = useState<'idle' | 'early' | 'tapped'>('idle');
  const [localReactionMs, setLocalReactionMs] = useState<number | null>(null);

  const lastSyncRevRef = useRef<number>(0);
  const lastTransitionIdRef = useRef<string>('');
  const hostInitRef = useRef<boolean>(false);
  const hostGreenTriggeredRef = useRef<boolean>(false);
  const hostResultResolvedRef = useRef<boolean>(false);
  const greenSfxPlayedRef = useRef<boolean>(false);

  const maxRounds = getSafeMaxRounds(room, 5);

  // ─── 1. Forensic Audit Logging ──────────────────────────────────────
  useEffect(() => {
    console.log(`[RD_AUDIT]
gameId=reaction-duel
file=src/pages/games/ReactionDuel.tsx
function=ReactionDuel
line=50
timerSource=AUTHORITATIVE_EVENT_TIMESTAMP
eventSource=gameSpecificState/reactionDuel
resultAuthority=HOST_AUTHORITATIVE_RESOLVER`);

    console.log(`[RD_CLOCK_SAMPLE]
playerId=${playerId}
dateNow=${Date.now()}
performanceNow=${Math.round(performance.now())}
firebaseTime=${syncState.updatedAt}
offset=0`);
  }, [playerId, syncState.updatedAt]);

  // ─── 2. Subscribe to Authoritative Game State ───────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const syncPath = `rooms/${room.roomId}/gameSpecificState/reactionDuel`;
    const syncRef = fb.ref(fb.db, syncPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val: ReactionDuelSyncState = normalizeReactionSyncState(snapshot.val(), room.currentRound || 1);
        if (val && val.revision >= lastSyncRevRef.current) {
          lastSyncRevRef.current = val.revision;
          lastTransitionIdRef.current = val.transitionId;
          setSyncState(val);

          // If round changed in sync state, reset local input state
          if (val.round !== syncState.round) {
            setLocalInputState('idle');
            setLocalReactionMs(null);
            greenSfxPlayedRef.current = false;
          }
        }
      }
    };

    fb.onValue(syncRef, listener);
    return () => {
      try {
        fb.off(syncRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, room?.currentRound, syncState.round]);

  // ─── 3. Host Creates Authoritative Round & Green Light Timestamp ────
  const initAuthoritativeRound = useCallback(
    async (roundNumber: number) => {
      if (!room?.roomId || !isHost) return;
      const fb = getSharedFirebase();
      if (!fb) return;

      const now = Date.now();
      const randomDelay = 2200 + Math.floor(Math.random() * 2600); // 2.2s - 4.8s
      const greenLightAt = now + randomDelay;
      const eventId = `reaction_${roundNumber}_1_${greenLightAt}`;

      console.log(`[RD_EVENT]
eventId=${eventId}
round=${roundNumber}
revision=1
greenLightAt=${greenLightAt}
phase=ready`);

      console.log(`[RD_GREEN_FLOW]
phase=ready
trigger=host_schedule
scheduledAt=${now}
actualTrigger=${greenLightAt}
source=HOST_AUTHORITATIVE_TIMELINE
authoritative=true`);

      hostGreenTriggeredRef.current = false;
      hostResultResolvedRef.current = false;
      greenSfxPlayedRef.current = false;
      setLocalInputState('idle');
      setLocalReactionMs(null);

      const nextSync: ReactionDuelSyncState = {
        round: roundNumber,
        eventId,
        phase: 'ready',
        roundStartedAt: now,
        greenLightAt,
        falseStartThreshold: greenLightAt - 40,
        randomDelayMs: randomDelay,
        winnerId: null,
        winnerReactionMs: null,
        inputs: {},
        rankings: [],
        revision: (lastSyncRevRef.current || 0) + 1,
        transitionId: `round_init_${now}_${roundNumber}`,
        updatedAt: now,
      };

      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/reactionDuel`),
        cleanFirebasePayload(nextSync)
      );

      nextRound(
        normalizeQuestion({
          id: `rd-${roundNumber}`,
          text: 'ประลองความเร็ว',
          optionA: greenLightAt.toString(),
        })
      );
    },
    [room?.roomId, isHost, nextRound]
  );

  // Host initializes round 1
  useEffect(() => {
    if (room && isHost && !hostInitRef.current) {
      hostInitRef.current = true;
      initAuthoritativeRound(room.currentRound || 1);
    }
  }, [room, isHost, initAuthoritativeRound]);

  // ─── 4. Green Light Phase Watcher (Authoritative Timeline) ──────────
  useEffect(() => {
    const ticker = setInterval(() => {
      const now = Date.now();

      // Check if green light timestamp reached
      if (syncState.phase === 'ready' && now >= syncState.greenLightAt) {
        if (!greenSfxPlayedRef.current) {
          greenSfxPlayedRef.current = true;
          sound.playBeep(true);

          console.log(`[RD_GREEN]
eventId=${syncState.eventId}
greenLightAt=${syncState.greenLightAt}
round=${syncState.round}
revision=${syncState.revision}`);
        }

        // Host transitions phase to 'green'
        if (isHost && !hostGreenTriggeredRef.current && room?.roomId) {
          hostGreenTriggeredRef.current = true;
          const fb = getSharedFirebase();
          if (fb) {
            const nextRev = (lastSyncRevRef.current || 0) + 1;
            fb.update(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/reactionDuel`), {
              phase: 'green',
              revision: nextRev,
              transitionId: `green_${now}_${nextRev}`,
              updatedAt: now,
            });
          }
        }
      }
    }, 25);

    return () => clearInterval(ticker);
  }, [syncState, isHost, room?.roomId]);

  // ─── 5. Authoritative Result Resolver (Host Only) ───────────────────
  const resolveRoundResult = useCallback(async () => {
    if (!room?.roomId || !isHost || hostResultResolvedRef.current) return;
    hostResultResolvedRef.current = true;
    sound.playReveal();

    const fb = getSharedFirebase();
    if (!fb) return;

    // Fetch latest inputs from Firebase
    const snap = await fb.get(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/reactionDuel/inputs`));
    const allInputs: Record<string, ReactionPlayerInput> = snap.exists() ? snap.val() : {};

    const playersMap = room.players || {};
    const playerIds = Object.keys(playersMap);

    const rankings: ReactionRankingItem[] = [];

    playerIds.forEach((pId) => {
      const inp = allInputs[pId];
      if (inp) {
        rankings.push({
          playerId: pId,
          playerName: playersMap[pId]?.name || 'Player',
          reactionMs: inp.reactionMs,
          isFalseStart: inp.isFalseStart,
          rank: 0,
        });
      } else {
        // Did not tap in time -> 99999ms
        rankings.push({
          playerId: pId,
          playerName: playersMap[pId]?.name || 'Player',
          reactionMs: 99999,
          isFalseStart: false,
          rank: 0,
        });
      }
    });

    // Sort: Valid reactions with lowest reactionMs first, false starts last
    rankings.sort((a, b) => {
      if (a.isFalseStart && !b.isFalseStart) return 1;
      if (!a.isFalseStart && b.isFalseStart) return -1;
      return a.reactionMs - b.reactionMs;
    });

    // Assign rank numbers
    rankings.forEach((r, idx) => {
      r.rank = idx + 1;
    });

    const winner = rankings.length > 0 && !rankings[0].isFalseStart && rankings[0].reactionMs < 99999 ? rankings[0] : null;

    console.log(`[RD_RESULT]
eventId=${syncState.eventId}
winnerId=${winner ? winner.playerId : 'none'}
winnerReaction=${winner ? winner.reactionMs : 'none'}
ranking=${JSON.stringify(rankings.map((r) => ({ id: r.playerId, ms: r.reactionMs, rank: r.rank })))}
falseStarts=${rankings.filter((r) => r.isFalseStart).map((r) => r.playerId).join(',') || 'none'}
revision=${syncState.revision + 1}`);

    // Update Room Scores if winner exists
    if (winner) {
      const currentScore = room.scores?.[winner.playerId] || 0;
      updateScores({ [winner.playerId]: currentScore + 1 });
    }

    const nextRev = (lastSyncRevRef.current || 0) + 1;
    await fb.update(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/reactionDuel`), {
      phase: 'result',
      winnerId: winner ? winner.playerId : null,
      winnerReactionMs: winner ? winner.reactionMs : null,
      rankings,
      revision: nextRev,
      transitionId: `result_${Date.now()}_${nextRev}`,
      updatedAt: Date.now(),
    });

    revealAnswers();
  }, [room?.roomId, room?.players, room?.scores, isHost, syncState.eventId, syncState.revision, updateScores, revealAnswers]);

  // Host auto-resolves when all players tapped or time window closed
  useEffect(() => {
    if (!isHost || syncState.phase === 'result' || hostResultResolvedRef.current) return;

    const playerIds = Object.keys(room?.players || {});
    const inputIds = Object.keys(syncState.inputs || {});

    // If all living players have submitted
    if (playerIds.length > 0 && inputIds.length >= playerIds.length) {
      resolveRoundResult();
    }
  }, [isHost, room?.players, syncState.inputs, syncState.phase, resolveRoundResult]);

  // ─── 6. Player Tap Handling (Authoritative Clock Difference) ────────
  const handleTap = async (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if (!room?.roomId || !playerId || localInputState !== 'idle' || syncState.phase === 'result') return;

    const tapTimestamp = Date.now();
    const isBeforeGreen = tapTimestamp < syncState.falseStartThreshold;

    console.log(`[RD_INPUT]
playerId=${playerId}
phase=${syncState.phase}
clientTimestamp=${tapTimestamp}
performanceTimestamp=${Math.round(performance.now())}
inputType=touch_click`);

    const inputId = `inp_${playerId}_${syncState.eventId}_${tapTimestamp}`;

    if (isBeforeGreen) {
      // ❌ False Start
      setLocalInputState('early');
      sound.playError();

      console.log(`[RD_FALSE_START]
playerId=${playerId}
eventId=${syncState.eventId}
inputTime=${tapTimestamp}
threshold=${syncState.falseStartThreshold}`);

      console.log(`[RD_INPUT_EVENT]
inputId=${inputId}
playerId=${playerId}
eventId=${syncState.eventId}
received=${tapTimestamp}
accepted=true`);

      const inputRecord: ReactionPlayerInput = {
        inputId,
        playerId,
        rawInputTimestamp: tapTimestamp,
        reactionMs: 99999,
        isFalseStart: true,
        submittedAt: Date.now(),
      };

      const fb = getSharedFirebase();
      if (fb) {
        await fb.set(
          fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/reactionDuel/inputs/${playerId}`),
          cleanFirebasePayload(inputRecord)
        );
      }
      submitAnswer('EARLY:99999');
    } else {
      // ⚡ Valid Reaction
      const calculatedReactionMs = Math.max(1, tapTimestamp - syncState.greenLightAt);
      setLocalReactionMs(calculatedReactionMs);
      setLocalInputState('tapped');
      sound.playSuccess();

      console.log(`[RD_REACTION]
playerId=${playerId}
eventId=${syncState.eventId}
inputTime=${tapTimestamp}
reactionTime=${calculatedReactionMs}`);

      console.log(`[RD_INPUT_EVENT]
inputId=${inputId}
playerId=${playerId}
eventId=${syncState.eventId}
received=${tapTimestamp}
accepted=true`);

      const inputRecord: ReactionPlayerInput = {
        inputId,
        playerId,
        rawInputTimestamp: tapTimestamp,
        reactionMs: calculatedReactionMs,
        isFalseStart: false,
        submittedAt: Date.now(),
      };

      const fb = getSharedFirebase();
      if (fb) {
        await fb.set(
          fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/reactionDuel/inputs/${playerId}`),
          cleanFirebasePayload(inputRecord)
        );
      }
      submitAnswer(`TIME:${calculatedReactionMs}`);
    }
  };

  // ─── 7. Next Round Handler ──────────────────────────────────────────
  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      initAuthoritativeRound(nextRoundNum);
      return normalizeQuestion({
        id: `rd-${nextRoundNum}`,
        text: 'ประลองความเร็ว',
        optionA: (Date.now() + 3000).toString(),
      });
    },
  });

  const handleStartNext = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    safeNext();
  };

  if (!room || !playerId) return null;

  const isGreenNow = syncState.phase === 'green' || Date.now() >= syncState.greenLightAt;
  const isResultPhase = syncState.phase === 'result';
  const winner = syncState.rankings.find((r) => r.rank === 1 && !r.isFalseStart);

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-xl mx-auto w-full select-none font-sans">
      {/* Header */}
      <div className="w-full text-center mb-4">
        <h2 className="text-2xl font-black text-slate-800 flex items-center justify-center gap-2">
          <Zap className="w-6 h-6 text-amber-500 fill-amber-500" />
          ประลองความเร็ว (Reaction Duel)
        </h2>
        <p className="text-sm text-slate-500 font-medium">
          รอบที่ {syncState.round} / {maxRounds}
        </p>
      </div>

      {/* ─── TAP ZONE (READY / GREEN / FALSE START) ────────────────────── */}
      {!isResultPhase && (
        <div className="w-full flex-1 flex flex-col items-center justify-center">
          <button
            type="button"
            onClick={handleTap}
            onTouchStart={handleTap}
            disabled={localInputState !== 'idle'}
            style={{ touchAction: 'manipulation' }}
            className={`w-full aspect-square max-w-md rounded-3xl p-8 flex flex-col items-center justify-center text-white shadow-2xl transition-all cursor-pointer select-none ${
              localInputState === 'early'
                ? 'bg-slate-700 ring-4 ring-rose-500/50'
                : localInputState === 'tapped'
                ? 'bg-indigo-600 ring-4 ring-indigo-400/50'
                : isGreenNow
                ? 'bg-emerald-500 animate-pulse active:scale-98 ring-4 ring-emerald-400'
                : 'bg-rose-500 hover:bg-rose-600 active:scale-98 ring-4 ring-rose-400/30'
            }`}
          >
            {localInputState === 'idle' && !isGreenNow && (
              <>
                <span className="text-6xl mb-4 animate-pulse">🔴</span>
                <span className="text-3xl font-black">รอสัญญาณสีเขียว...</span>
                <span className="text-sm opacity-80 mt-2 font-medium">ห้ามแตะก่อนเด็ดขาด!</span>
              </>
            )}

            {localInputState === 'idle' && isGreenNow && (
              <>
                <span className="text-7xl mb-4 animate-bounce">⚡</span>
                <span className="text-4xl sm:text-5xl font-black tracking-wider">แตะเลยยยย!</span>
                <span className="text-sm opacity-90 mt-2 font-bold">TAP NOW!</span>
              </>
            )}

            {localInputState === 'early' && (
              <>
                <span className="text-6xl mb-4">❌</span>
                <span className="text-3xl font-bold">แตะเร็วเกินไป! ฟาวล์</span>
                <span className="text-sm opacity-80 mt-2 font-medium">รอบทสรุปผลรอบนี้นะ</span>
              </>
            )}

            {localInputState === 'tapped' && (
              <>
                <span className="text-6xl mb-4">⚡</span>
                <span className="text-4xl font-black font-mono">{localReactionMs} ms</span>
                <span className="text-sm opacity-80 mt-2 font-bold">บันทึกเวลาเรียบร้อย!</span>
              </>
            )}
          </button>

          {isHost && (
            <Button
              variant="outline"
              className="mt-6 w-full max-w-md py-4 font-bold cursor-pointer"
              onClick={resolveRoundResult}
            >
              ดูผลลัพธ์รอบนี้ 📊
            </Button>
          )}
        </div>
      )}

      {/* ─── RESULT SCREEN ──────────────────────────────────────────────── */}
      {isResultPhase && (
        <div className="w-full bg-white rounded-3xl p-6 border border-slate-100 shadow-xl space-y-6">
          {winner && (
            <div className="text-center p-6 bg-amber-50 rounded-2xl border border-amber-200 animate-scale-up">
              <Trophy className="w-12 h-12 text-amber-500 mx-auto mb-2 animate-bounce" />
              <h3 className="text-xl font-bold text-slate-800">
                {winner.playerName} เร็วที่สุดในรอบนี้! ⚡
              </h3>
              <p className="text-amber-700 font-black text-3xl mt-1 font-mono">{winner.reactionMs} ms</p>
            </div>
          )}

          <div>
            <h4 className="font-bold text-slate-700 mb-3 text-sm">สรุปเวลาของทุกคนในรอบนี้:</h4>
            <div className="space-y-2">
              {syncState.rankings.map((r, idx) => (
                <div
                  key={r.playerId}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border ${
                    idx === 0 && !r.isFalseStart
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950 font-bold'
                      : r.isFalseStart
                      ? 'bg-rose-50/60 border-rose-200 text-rose-800'
                      : 'bg-slate-50 border-slate-100 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-400 w-5 text-center">{idx + 1}</span>
                    <Avatar name={r.playerName || 'Player'} size="sm" />
                    <span className="font-bold text-xs sm:text-sm">{r.playerName}</span>
                  </div>
                  <span className={`font-mono font-black text-xs sm:text-sm ${r.isFalseStart ? 'text-rose-500' : 'text-slate-800'}`}>
                    {r.isFalseStart ? 'ฟาวล์ (Early Tap)' : `${r.reactionMs} ms`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {isHost ? (
            <Button
              size="lg"
              className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg cursor-pointer disabled:opacity-60"
              onClick={handleStartNext}
              disabled={isTransitioning}
            >
              <RotateCcw className="w-5 h-5 mr-2" />
              {isTransitioning
                ? '⏳ กำลังเปลี่ยนรอบ...'
                : syncState.round >= maxRounds
                ? 'ดูผลคะแนนรวม 🏆'
                : 'รอบถัดไป ➔'}
            </Button>
          ) : (
            <p className="text-sm text-slate-400 text-center font-medium py-4">⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...</p>
          )}
        </div>
      )}
    </div>
  );
}
export default ReactionDuel;
