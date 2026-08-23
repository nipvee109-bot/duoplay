import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useRoomStore } from '../../store/roomStore';
import {
  ChaosMatchState,
  ChaosPlayerState,
  MicrogameType,
  MICROGAMES,
  COMEBACK_CHOICES,
  ComebackChoice,
  PLAYER_THEMES,
  initializeChaosRushMatch,
  generateChaosRound,
  computeRoundPlacements,
  calculateDistance,
  calculateRingOut,
  calculateKnockback,
  CollisionEvent,
  QUICK_EMOTES,
  POWER_UPS,
  HazardObject,
} from '../../games/chaosrush/chaosRushEngine';
import { sound } from '../../utils/sound';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';
import {
  ArrowLeft,
  RefreshCw,
  Flame,
  Zap,
  Trophy,
  Crown,
  Sparkles,
  Timer,
  AlertCircle,
  Bomb,
  Target,
  Smile,
  Shield,
  CheckCircle,
  XCircle,
  Settings,
  TrendingUp,
  Skull,
  Users,
} from 'lucide-react';

export const ChaosRush: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Test / Debug Mode Check
  const isDebugMode = searchParams.get('test') === 'true' || searchParams.get('debug') === 'true';

  const room = useRoomStore((s) => s.room);
  const myPlayerId = useRoomStore((s) => s.playerId);
  const isHost = useRoomStore((s) => s.isHost);
  const updateScores = useRoomStore((s) => s.updateScores);

  // Debug settings
  const [debugGameType, setDebugGameType] = useState<MicrogameType>('STEAL_THE_STAR');
  const [debugPlayerCount, setDebugPlayerCount] = useState<number>(4);

  // High-frequency render clock (100ms) for ultra-smooth timestamp-based countdown
  const [nowTime, setNowTime] = useState(Date.now());
  useEffect(() => {
    const clockInterval = setInterval(() => setNowTime(Date.now()), 100);
    return () => clearInterval(clockInterval);
  }, []);

  // Players in Room
  const playerList = useMemo(() => {
    if (isDebugMode) {
      const bots = [
        { playerId: 'debug_p1', name: 'คุณ' },
        { playerId: 'debug_p2', name: 'แฟน' },
        { playerId: 'debug_p3', name: 'เพื่อน 1' },
        { playerId: 'debug_p4', name: 'เพื่อน 2' },
        { playerId: 'debug_p5', name: 'เพื่อน 3' },
        { playerId: 'debug_p6', name: 'เพื่อน 4' },
      ];
      return bots.slice(0, debugPlayerCount);
    }

    if (room?.players && Object.keys(room.players).length > 0) {
      return Object.values(room.players).map((p) => ({ playerId: p.playerId, name: p.name }));
    }
    return [
      { playerId: myPlayerId || 'p1', name: 'คุณ' },
      { playerId: 'bot_2', name: 'แฟน' },
      { playerId: 'bot_3', name: 'เพื่อน 1' },
      { playerId: 'bot_4', name: 'เพื่อน 2' },
    ];
  }, [room?.players, myPlayerId, isDebugMode, debugPlayerCount]);

  const baseSeed = useMemo(() => {
    let hash = 0;
    const str = (room?.roomId || 'chaos_default_room') + (room?.createdAt || '98765');
    for (let i = 0; i < str.length; i++) {
      hash = (Math.imul(31, hash) + str.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  }, [room?.roomId, room?.createdAt]);

  const [matchNumber, setMatchNumber] = useState(1);
  const [matchState, setMatchState] = useState<ChaosMatchState>(() => {
    const m = initializeChaosRushMatch(baseSeed, playerList, 1, [], isDebugMode ? debugGameType : undefined);
    m.currentRound.phaseStartedAt = Date.now();
    m.currentRound.phaseDurationMs = 3000;
    return m;
  });

  // Local Microgame Interactive States
  const effectiveMyId = isDebugMode ? 'debug_p1' : myPlayerId || 'p1';
  const [localTapCount, setLocalTapCount] = useState(0);
  const [localCombo, setLocalCombo] = useState(1);
  const [tapButtonPos, setTapButtonPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [localPos, setLocalPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [localBalance, setLocalBalance] = useState(50);
  const [localRacePos, setLocalRacePos] = useState(10);
  const [localMemorySeq, setLocalMemorySeq] = useState<number[]>([]);
  const [memoryShowSequence, setMemoryShowSequence] = useState(true);
  const [lastSecondStopped, setLastSecondStopped] = useState(false);
  const [lastSecondValue, setLastSecondValue] = useState<number | null>(null);
  const [fallingHazards, setFallingHazards] = useState<HazardObject[]>([]);
  const [isSafeTileSelected, setIsSafeTileSelected] = useState<number | null>(null);
  const [activeTargetId, setActiveTargetId] = useState<number>(0);
  const [fakeTargetId, setFakeTargetId] = useState<number>(1);
  const [isDoubleOrNothing, setIsDoubleOrNothing] = useState(false);
  const [showComebackModal, setShowComebackModal] = useState(false);
  const [selectedComeback, setSelectedComeback] = useState<ComebackChoice | null>(null);
  const [floatingEmotes, setFloatingEmotes] = useState<{ id: string; sender: string; emote: string }[]>([]);

  const hostInitializedRef = useRef(false);
  const lastProcessedHitEventRef = useRef<string>('');

  // ─── 1. Authoritative Timestamp-Derived Countdown Values ──────────────
  const round = matchState.currentRound;
  const elapsedMs = Math.max(0, nowTime - (round?.phaseStartedAt || nowTime));
  const phaseDuration = round?.phaseDurationMs || 3000;
  const remainingMs = Math.max(0, phaseDuration - elapsedMs);
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const preciseSeconds = (remainingMs / 1000).toFixed(2);
  const countdownDisplaySec = Math.max(1, Math.ceil(remainingMs / 1000));

  // ─── 2. Firebase Real-Time State Subscription & Synchronization ──────
  useEffect(() => {
    if (isDebugMode || !room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const statePath = `rooms/${room.roomId}/gameSpecificState/chaosRush/state`;
    const stateRef = fb.ref(fb.db, statePath);

    if (isHost && !hostInitializedRef.current) {
      hostInitializedRef.current = true;
      fb.get(stateRef).then((snapshot: any) => {
        if (!snapshot.exists()) {
          const initialMatch = initializeChaosRushMatch(baseSeed, playerList, matchNumber);
          initialMatch.currentRound.phaseStartedAt = Date.now();
          initialMatch.currentRound.phaseDurationMs = 3000;
          fb.set(stateRef, cleanFirebasePayload(initialMatch));
          setMatchState(initialMatch);
        }
      }).catch(console.error);
    }

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = snapshot.val() as ChaosMatchState;
        if (val) {
          setMatchState((prev) => {
            // Merge remote players while preserving local responsive position
            const mergedPlayers = { ...val.players };
            if (myPlayerId && prev.players[myPlayerId]) {
              mergedPlayers[myPlayerId] = {
                ...mergedPlayers[myPlayerId],
                posX: prev.players[myPlayerId].posX,
                posY: prev.players[myPlayerId].posY,
                localScoreCount: prev.players[myPlayerId].localScoreCount,
                raceProgress: prev.players[myPlayerId].raceProgress,
                balancePos: prev.players[myPlayerId].balancePos,
                chosenTile: prev.players[myPlayerId].chosenTile,
              };
            }
            return {
              ...val,
              players: mergedPlayers,
            };
          });
        }
      }
    };

    fb.onValue(stateRef, listener);
    return () => {
      try {
        fb.off(stateRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, isHost, baseSeed, playerList, matchNumber, isDebugMode, myPlayerId]);

  const syncMatchState = useCallback((updater: (prev: ChaosMatchState) => ChaosMatchState) => {
    setMatchState((prev) => {
      const next = updater(prev);
      if (!isDebugMode && room?.roomId) {
        const fb = getSharedFirebase();
        if (fb) {
          const statePath = `rooms/${room.roomId}/gameSpecificState/chaosRush/state`;
          const stateRef = fb.ref(fb.db, statePath);
          fb.set(stateRef, cleanFirebasePayload(next)).catch(console.error);
        }
      }
      return next;
    });
  }, [room?.roomId, isDebugMode]);

  // ─── 3. Reset Round Local States on Stage Transition ──────────────────
  useEffect(() => {
    const initX = 25 + ((matchState.players[effectiveMyId]?.playerIndex || 0) % 3) * 25;
    const initY = 30 + Math.floor((matchState.players[effectiveMyId]?.playerIndex || 0) / 3) * 35;

    setLocalTapCount(0);
    setLocalCombo(1);
    setLocalPos({ x: initX, y: initY });
    setLocalBalance(50);
    setLocalRacePos(10);
    setLocalMemorySeq([]);
    setMemoryShowSequence(true);
    setLastSecondStopped(false);
    setLastSecondValue(null);
    setIsSafeTileSelected(null);
    setIsDoubleOrNothing(false);
    setTapButtonPos({ x: 50, y: 50 });

    if (matchState.currentRound.hazards) {
      setFallingHazards(matchState.currentRound.hazards);
    }

    if (matchState.currentRound.microgame.type === 'MEMORY_BLAST') {
      const t = setTimeout(() => setMemoryShowSequence(false), 2500);
      return () => clearTimeout(t);
    }

    // Check Comeback Eligibility
    const scores = Object.values(matchState.scores);
    const maxScore = Math.max(...scores, 0);
    const myScore = matchState.scores[effectiveMyId] || 0;
    if (
      (matchState.currentRound.storyPhase === 'COMEBACK' || matchState.currentRound.storyPhase === 'FINAL_CHAOS') &&
      maxScore - myScore >= 6 &&
      !matchState.players[effectiveMyId]?.usedComeback
    ) {
      setShowComebackModal(true);
    }
  }, [matchState.currentRoundIndex, matchState.currentRound.microgame.type, matchState.currentRound.storyPhase, effectiveMyId]);

  // ─── 4. Score Accumulation Tick for STEAL_THE_STAR (Authoritative) ────
  useEffect(() => {
    if (matchState.phase !== 'playing') return;
    if (matchState.currentRound.microgame.type !== 'STEAL_THE_STAR') return;

    const starScoreInterval = setInterval(() => {
      syncMatchState((prev) => {
        const starOwnerId = prev.currentRound.starOwnerId;
        if (!starOwnerId || !prev.players[starOwnerId]) return prev;

        const updatedPlayers = { ...prev.players };
        const p = updatedPlayers[starOwnerId];
        updatedPlayers[starOwnerId] = {
          ...p,
          localScoreCount: p.localScoreCount + 5,
        };

        return { ...prev, players: updatedPlayers };
      });
    }, 1000);

    return () => clearInterval(starScoreInterval);
  }, [matchState.phase, matchState.currentRound.microgame.type, syncMatchState]);

  // ─── 5. Hazard & Bot Movement Simulation Loop ────────────────────────
  useEffect(() => {
    if (matchState.phase !== 'playing') return;

    // Meteors falling for DODGE_DROP or FINAL_CHAOS
    if (matchState.currentRound.microgame.type === 'DODGE_DROP' || matchState.currentRound.isFinalChaos) {
      const interval = setInterval(() => {
        setFallingHazards((prev) =>
          prev.map((h) => ({
            ...h,
            y: h.y > 105 ? -10 : h.y + 4,
            x: h.y > 105 ? 10 + Math.random() * 80 : h.x,
          }))
        );
      }, 100);
      return () => clearInterval(interval);
    }

    // Flashing Target for TARGET_SNAP
    if (matchState.currentRound.microgame.type === 'TARGET_SNAP') {
      const interval = setInterval(() => {
        const nextActive = Math.floor(Math.random() * 4);
        setActiveTargetId(nextActive);
        setFakeTargetId((nextActive + 1) % 4);
      }, 1400);
      return () => clearInterval(interval);
    }

    // Platform Tilting for BALANCE_BREAK
    if (matchState.currentRound.microgame.type === 'BALANCE_BREAK') {
      const interval = setInterval(() => {
        setLocalBalance((prev) => {
          const drift = (Math.random() - 0.5) * 6;
          return Math.max(0, Math.min(100, prev + drift));
        });
      }, 200);
      return () => clearInterval(interval);
    }
  }, [matchState.phase, matchState.currentRound.microgame.type, matchState.currentRound.isFinalChaos]);

  // ─── 6. Live Multi-player Bot Movement & Collision Simulation ────────
  useEffect(() => {
    if (matchState.phase !== 'playing') return;

    const botInterval = setInterval(() => {
      syncMatchState((prev) => {
        const updatedPlayers = { ...prev.players };
        const otherPids = Object.keys(updatedPlayers).filter((id) => id !== effectiveMyId);
        let updatedRound = { ...prev.currentRound };
        let updatedNarrative = [...prev.narrativeLog];

        otherPids.forEach((pid) => {
          const p = updatedPlayers[pid];
          if (!p || !p.isAlive) return;

          // 1. Move around in spatial games
          const dx = (Math.random() - 0.5) * 12;
          const dy = (Math.random() - 0.5) * 12;
          let nx = Math.min(88, Math.max(12, p.posX + dx));
          let ny = Math.min(82, Math.max(18, p.posY + dy));

          // 2. STEAL_THE_STAR Bot Chase / Pick logic
          if (updatedRound.microgame.type === 'STEAL_THE_STAR') {
            const currentOwner = updatedRound.starOwnerId;
            const now = Date.now();
            const cooldownPassed = now - (updatedRound.starLastTransferAt || 0) > (updatedRound.starPickupCooldownMs || 300);

            if (!currentOwner) {
              // Star in center (50, 50)
              if (calculateDistance({ posX: nx, posY: ny }, { posX: 50, posY: 50 }) <= 14) {
                updatedRound.starOwnerId = pid;
                updatedRound.starLastTransferAt = now;
                updatedNarrative = [`⭐ ${p.name} คว้าดาวทองคำเป็นคนแรก!`, ...updatedNarrative.slice(0, 4)];
              }
            } else if (currentOwner !== pid && cooldownPassed) {
              const ownerP = updatedPlayers[currentOwner];
              if (ownerP && calculateDistance({ posX: nx, posY: ny }, { posX: ownerP.posX, posY: ownerP.posY }) <= 10) {
                updatedRound.starOwnerId = pid;
                updatedRound.starLastTransferAt = now;
                updatedNarrative = [`⚡ ${p.name} แย่งดาวจาก ${ownerP.name}!`, ...updatedNarrative.slice(0, 4)];
              }
            }
          }

          // 3. CROWD_PUSH / FINAL_CHAOS Bot Knockback Physics
          if (updatedRound.microgame.type === 'CROWD_PUSH' || updatedRound.isFinalChaos) {
            // Check collision with other players
            Object.keys(updatedPlayers).forEach((otherId) => {
              if (otherId === pid) return;
              const target = updatedPlayers[otherId];
              if (!target || !target.isAlive) return;

              const dist = calculateDistance({ posX: nx, posY: ny }, { posX: target.posX, posY: target.posY });
              if (dist <= 8) {
                const power = target.hasShield ? 4 : 12;
                const kb = calculateKnockback({ posX: nx, posY: ny }, { posX: target.posX, posY: target.posY }, power);

                updatedPlayers[otherId] = {
                  ...target,
                  posX: kb.newX,
                  posY: kb.newY,
                  isAlive: !kb.isRingOut,
                };

                if (kb.isRingOut) {
                  updatedNarrative = [`💥 ${target.name} โดน ${p.name} ชนตกเวที Ring Out!`, ...updatedNarrative.slice(0, 4)];
                  p.localScoreCount += 20;
                }
              }
            });
          }

          // 4. Race sprint progress
          const nr = Math.min(92, (p.raceProgress || 10) + Math.random() * 4);

          // 5. Balance sway
          const nb = Math.min(90, Math.max(10, (p.balancePos || 50) + (Math.random() - 0.5) * 8));

          // 6. Safe tile choice
          const chosenTile = p.chosenTile !== undefined ? p.chosenTile : Math.floor(Math.random() * 4);

          // 7. Hot potato bot pass
          let hasBomb = p.hasBomb;
          if (hasBomb && Math.random() < 0.15) {
            hasBomb = false;
            const target = otherPids[Math.floor(Math.random() * otherPids.length)] || effectiveMyId;
            if (updatedPlayers[target]) updatedPlayers[target].hasBomb = true;
          }

          updatedPlayers[pid] = {
            ...p,
            posX: nx,
            posY: ny,
            raceProgress: nr,
            balancePos: nb,
            chosenTile,
            hasBomb,
            localScoreCount: p.localScoreCount + 1,
          };
        });

        return { ...prev, players: updatedPlayers, currentRound: updatedRound, narrativeLog: updatedNarrative };
      });
    }, 500);

    return () => clearInterval(botInterval);
  }, [matchState.phase, effectiveMyId, syncMatchState]);

  // ─── 7. Keyboard Controls (PC Navigation) ─────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (matchState.phase !== 'playing') return;

      if (e.key === 'ArrowUp' || e.key === 'KeyW') handleMove(0, -10);
      if (e.key === 'ArrowDown' || e.key === 'KeyS') handleMove(0, 10);
      if (e.key === 'ArrowLeft' || e.key === 'KeyA') {
        handleMove(-10, 0);
        if (matchState.currentRound.microgame.type === 'BALANCE_BREAK') {
          setLocalBalance((b) => Math.max(0, b - 8));
        }
      }
      if (e.key === 'ArrowRight' || e.key === 'KeyD') {
        handleMove(10, 0);
        if (matchState.currentRound.microgame.type === 'BALANCE_BREAK') {
          setLocalBalance((b) => Math.min(100, b + 8));
        }
        if (matchState.currentRound.microgame.type === 'RACE_LINE') {
          handleRaceSprint();
        }
      }
      if (e.key === 'Space') {
        if (matchState.currentRound.microgame.type === 'TAP_FRENZY') handleTapFrenzy();
        if (matchState.currentRound.microgame.type === 'LAST_SECOND') handleLastSecondStop();
        if (matchState.currentRound.microgame.type === 'RACE_LINE') handleRaceSprint();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [matchState.phase, matchState.currentRound.microgame.type]);

  // ─── 8. Authoritative Host Phase Progression (Timestamp-Driven) ───────
  useEffect(() => {
    if ((!isHost && !isDebugMode) || matchState.phase === 'match_result') return;

    // Check if phase expired
    if (remainingMs <= 0) {
      syncMatchState((prev) => {
        // Transition: match_intro -> countdown
        if (prev.phase === 'match_intro') {
          sound.playClick();
          return {
            ...prev,
            phase: 'countdown',
            currentRound: {
              ...prev.currentRound,
              phaseStartedAt: Date.now(),
              phaseDurationMs: 3000,
            },
          };
        }

        // Transition: countdown -> playing
        if (prev.phase === 'countdown') {
          sound.playClick();
          const playDuration = prev.currentRound.playDurationMs || prev.currentRound.durationSec * 1000;
          return {
            ...prev,
            phase: 'playing',
            currentRound: {
              ...prev.currentRound,
              phaseStartedAt: Date.now(),
              phaseDurationMs: playDuration,
            },
          };
        }

        // Transition: playing -> round_result
        if (prev.phase === 'playing') {
          sound.playSuccess();
          const playerArray = Object.values(prev.players);
          const placements = computeRoundPlacements(playerArray, prev.currentRound.isFinalChaos);

          const updatedScores = { ...prev.scores };
          const updatedPlayers = { ...prev.players };

          placements.forEach((pl) => {
            updatedScores[pl.playerId] = (updatedScores[pl.playerId] || 0) + pl.pointsAwarded;
            if (updatedPlayers[pl.playerId]) {
              updatedPlayers[pl.playerId].score = updatedScores[pl.playerId];
              updatedPlayers[pl.playerId].currentRoundScore = pl.pointsAwarded;
            }
          });

          // Check Lead Change
          const sortedByScore = Object.values(updatedPlayers).sort((a, b) => b.score - a.score);
          const newLeader = sortedByScore[0];
          const oldLeaderId = prev.leaderPlayerId;
          let narrativeEvent = '';
          if (newLeader && newLeader.playerId !== oldLeaderId) {
            narrativeEvent = `🥇 ${newLeader.name} ขึ้นนำเป็นจ่าฝูงแล้ว!`;
            sound.playSuccess();
          } else if (sortedByScore.length >= 2 && sortedByScore[0].score - sortedByScore[1].score <= 2) {
            narrativeEvent = `🔥 คะแนนสูสีมาก! ห่างกันเพียง ${sortedByScore[0].score - sortedByScore[1].score} แต้ม!`;
          }

          return {
            ...prev,
            phase: 'round_result',
            scores: updatedScores,
            players: updatedPlayers,
            leaderPlayerId: newLeader?.playerId,
            narrativeLog: narrativeEvent ? [narrativeEvent, ...prev.narrativeLog] : prev.narrativeLog,
            currentRound: {
              ...prev.currentRound,
              phaseStartedAt: Date.now(),
              phaseDurationMs: 3000,
            },
          };
        }

        // Transition: round_result -> next round or match_result
        if (prev.phase === 'round_result') {
          const nextRoundIdx = prev.currentRoundIndex + 1;
          const isFinalRound = nextRoundIdx === prev.totalRounds - 1;
          const isMatchEnd = nextRoundIdx >= prev.totalRounds;

          if (isMatchEnd) {
            const topPlayer = Object.values(prev.players).sort((a, b) => b.score - a.score)[0];
            if (room?.roomId && updateScores && !isDebugMode) {
              updateScores(prev.scores);
            }
            sound.playSuccess();
            return {
              ...prev,
              phase: 'match_result',
              winnerPlayerId: topPlayer?.playerId,
            };
          }

          const nextType = prev.recentMicrogames[nextRoundIdx] || 'TAP_FRENZY';
          const nextRoundData = generateChaosRound(
            nextRoundIdx + 1,
            isFinalRound,
            nextType,
            Math.floor(Math.random() * 100000)
          );
          nextRoundData.phaseStartedAt = Date.now();
          nextRoundData.phaseDurationMs = 3000;

          const resetPlayers = { ...prev.players };
          Object.keys(resetPlayers).forEach((pid, pIdx) => {
            resetPlayers[pid].isAlive = true;
            resetPlayers[pid].localScoreCount = 0;
            resetPlayers[pid].comboCount = 0;
            resetPlayers[pid].currentRoundScore = 0;
            resetPlayers[pid].isDoubleOrNothing = false;
            resetPlayers[pid].activeComeback = undefined;
            resetPlayers[pid].posX = 25 + (pIdx % 3) * 25;
            resetPlayers[pid].posY = 30 + Math.floor(pIdx / 3) * 35;
            resetPlayers[pid].raceProgress = 10;
            resetPlayers[pid].balancePos = 50;
            resetPlayers[pid].chosenTile = undefined;
          });

          return {
            ...prev,
            currentRoundIndex: nextRoundIdx,
            currentRound: nextRoundData,
            phase: 'countdown',
            players: resetPlayers,
          };
        }

        return prev;
      });
    }
  }, [remainingMs, isHost, isDebugMode, matchState.phase, syncMatchState, room?.roomId, updateScores]);

  // ─── 9. Action Handlers ──────────────────────────────────────────────
  const handleTapFrenzy = () => {
    sound.playClick();
    const nextCombo = Math.min(4, localCombo + 1);
    setLocalCombo(nextCombo);
    const newCount = localTapCount + nextCombo;
    setLocalTapCount(newCount);

    setTapButtonPos({
      x: 20 + Math.floor(Math.random() * 60),
      y: 25 + Math.floor(Math.random() * 50),
    });

    syncMatchState((prev) => {
      const p = prev.players[effectiveMyId];
      if (!p) return prev;
      return {
        ...prev,
        players: {
          ...prev.players,
          [effectiveMyId]: { ...p, localScoreCount: newCount, comboCount: nextCombo },
        },
      };
    });
  };

  const handleMove = (dx: number, dy: number) => {
    sound.playClick();
    const isSpeedBoost = activePlayer?.activeComeback === 'SPEED_BOOST';
    const multiplier = isSpeedBoost ? 1.5 : 1;

    const newX = Math.min(Math.max(10, localPos.x + dx * multiplier), 90);
    const newY = Math.min(Math.max(15, localPos.y + dy * multiplier), 85);
    setLocalPos({ x: newX, y: newY });

    syncMatchState((prev) => {
      const p = prev.players[effectiveMyId];
      if (!p) return prev;

      let bonus = 1;
      let updatedRound = { ...prev.currentRound };
      let updatedNarrative = [...prev.narrativeLog];
      let updatedPlayers = { ...prev.players };

      // COLOR_GRAB zone evaluation
      if (prev.currentRound.microgame.type === 'COLOR_GRAB') {
        const inRightZone =
          (prev.currentRound.targetColorName?.includes('แดง') && newX < 50 && newY < 50) ||
          (prev.currentRound.targetColorName?.includes('น้ำเงิน') && newX >= 50 && newY < 50) ||
          (prev.currentRound.targetColorName?.includes('เขียว') && newX < 50 && newY >= 50) ||
          (prev.currentRound.targetColorName?.includes('เหลือง') && newX >= 50 && newY >= 50);
        if (inRightZone) bonus = 50;
      }

      // STEAL_THE_STAR Player Touch / Steal Logic
      if (prev.currentRound.microgame.type === 'STEAL_THE_STAR') {
        const currentOwner = prev.currentRound.starOwnerId;
        const now = Date.now();
        const cooldownPassed = now - (prev.currentRound.starLastTransferAt || 0) > (prev.currentRound.starPickupCooldownMs || 300);

        if (!currentOwner) {
          // Grab unheld star from center
          if (calculateDistance({ posX: newX, posY: newY }, { posX: 50, posY: 50 }) <= 14) {
            sound.playSuccess();
            updatedRound.starOwnerId = effectiveMyId;
            updatedRound.starLastTransferAt = now;
            updatedNarrative = [`⭐ ${p.name} คว้าดาวทองคำเป็นคนแรก!`, ...updatedNarrative.slice(0, 4)];
            bonus += 15;
          }
        } else if (currentOwner !== effectiveMyId && cooldownPassed) {
          // Steal star from owner
          const ownerP = prev.players[currentOwner];
          if (ownerP && calculateDistance({ posX: newX, posY: newY }, { posX: ownerP.posX, posY: ownerP.posY }) <= 10) {
            sound.playSuccess();
            updatedRound.starOwnerId = effectiveMyId;
            updatedRound.starLastTransferAt = now;
            updatedNarrative = [`⚡ ${p.name} แย่งดาวจาก ${ownerP.name}!`, ...updatedNarrative.slice(0, 4)];
            bonus += 25;
          }
        }
      }

      // CROWD_PUSH & FINAL_CHAOS Collision & Knockback
      if (prev.currentRound.microgame.type === 'CROWD_PUSH' || prev.currentRound.isFinalChaos) {
        Object.keys(updatedPlayers).forEach((otherId) => {
          if (otherId === effectiveMyId) return;
          const target = updatedPlayers[otherId];
          if (!target || !target.isAlive) return;

          const dist = calculateDistance({ posX: newX, posY: newY }, { posX: target.posX, posY: target.posY });
          if (dist <= 8) {
            sound.playClick();
            const power = target.hasShield ? 4 : isSpeedBoost ? 18 : 12;
            const kb = calculateKnockback({ posX: newX, posY: newY }, { posX: target.posX, posY: target.posY }, power);

            updatedPlayers[otherId] = {
              ...target,
              posX: kb.newX,
              posY: kb.newY,
              isAlive: !kb.isRingOut,
            };

            if (kb.isRingOut) {
              sound.playSuccess();
              updatedNarrative = [`💥 ${target.name} โดน ${p.name} ชนตกเวที Ring Out!`, ...updatedNarrative.slice(0, 4)];
              bonus += 30;
            }
          }
        });
      }

      updatedPlayers[effectiveMyId] = {
        ...p,
        posX: newX,
        posY: newY,
        localScoreCount: p.localScoreCount + bonus,
      };

      return {
        ...prev,
        players: updatedPlayers,
        currentRound: updatedRound,
        narrativeLog: updatedNarrative,
      };
    });
  };

  const handleRaceSprint = () => {
    sound.playClick();
    const isSpeedBoost = activePlayer?.activeComeback === 'SPEED_BOOST';
    const step = isSpeedBoost ? 10 : 6;
    const nextPos = Math.min(92, localRacePos + step);
    setLocalRacePos(nextPos);

    syncMatchState((prev) => {
      const p = prev.players[effectiveMyId];
      if (!p) return prev;
      return {
        ...prev,
        players: {
          ...prev.players,
          [effectiveMyId]: { ...p, raceProgress: nextPos, localScoreCount: nextPos },
        },
      };
    });
  };

  const handlePassBomb = (targetPlayerId: string) => {
    sound.playSuccess();
    syncMatchState((prev) => {
      const updated = { ...prev.players };
      if (updated[effectiveMyId]) updated[effectiveMyId].hasBomb = false;
      if (updated[targetPlayerId]) updated[targetPlayerId].hasBomb = true;
      return { ...prev, players: updated };
    });
  };

  const handleSelectSafeTile = (tileIndex: number) => {
    sound.playClick();
    setIsSafeTileSelected(tileIndex);

    const isCorrect = tileIndex === matchState.currentRound.targetSafeIndex;
    syncMatchState((prev) => {
      const p = prev.players[effectiveMyId];
      if (!p) return prev;
      return {
        ...prev,
        players: {
          ...prev.players,
          [effectiveMyId]: { ...p, chosenTile: tileIndex, localScoreCount: isCorrect ? 50 : 0 },
        },
      };
    });
  };

  const handleTargetClick = (targetId: number) => {
    sound.playClick();
    const isGold = targetId === activeTargetId;
    const isFake = targetId === fakeTargetId;

    if (isGold) {
      sound.playSuccess();
      syncMatchState((prev) => {
        const p = prev.players[effectiveMyId];
        if (!p) return prev;
        return {
          ...prev,
          players: {
            ...prev.players,
            [effectiveMyId]: { ...p, localScoreCount: p.localScoreCount + 25 },
          },
        };
      });
    } else if (isFake) {
      sound.playError();
      syncMatchState((prev) => {
        const p = prev.players[effectiveMyId];
        if (!p) return prev;
        return {
          ...prev,
          players: {
            ...prev.players,
            [effectiveMyId]: { ...p, localScoreCount: Math.max(0, p.localScoreCount - 10) },
          },
        };
      });
    }
  };

  const handleMemoryTap = (idx: number) => {
    sound.playClick();
    const newSeq = [...localMemorySeq, idx];
    setLocalMemorySeq(newSeq);

    const targetSeq = matchState.currentRound.targetSequence || [0, 1, 2, 3];
    const isMatching = newSeq.every((v, i) => v === targetSeq[i]);
    if (isMatching && newSeq.length === targetSeq.length) {
      sound.playSuccess();
      syncMatchState((prev) => {
        const p = prev.players[effectiveMyId];
        if (!p) return prev;
        return {
          ...prev,
          players: {
            ...prev.players,
            [effectiveMyId]: { ...p, localScoreCount: p.localScoreCount + 60 },
          },
        };
      });
    }
  };

  const handleLastSecondStop = () => {
    if (lastSecondStopped) return;
    setLastSecondStopped(true);
    sound.playSuccess();

    setLastSecondValue(Number(preciseSeconds));
    const score = Math.max(0, Math.floor(100 - Number(preciseSeconds) * 10));

    syncMatchState((prev) => {
      const p = prev.players[effectiveMyId];
      if (!p) return prev;
      return {
        ...prev,
        players: {
          ...prev.players,
          [effectiveMyId]: { ...p, localScoreCount: score },
        },
      };
    });
  };

  const handleActivateComeback = (choice: ComebackChoice) => {
    sound.playSuccess();
    setSelectedComeback(choice);
    setShowComebackModal(false);

    syncMatchState((prev) => {
      const p = prev.players[effectiveMyId];
      if (!p) return prev;
      return {
        ...prev,
        players: {
          ...prev.players,
          [effectiveMyId]: { ...p, activeComeback: choice, usedComeback: true },
        },
      };
    });
  };

  const handleToggleDoubleOrNothing = () => {
    sound.playClick();
    const nextVal = !isDoubleOrNothing;
    setIsDoubleOrNothing(nextVal);

    syncMatchState((prev) => {
      const p = prev.players[effectiveMyId];
      if (!p) return prev;
      return {
        ...prev,
        players: {
          ...prev.players,
          [effectiveMyId]: { ...p, isDoubleOrNothing: nextVal },
        },
      };
    });
  };

  const sendEmote = (emote: string) => {
    sound.playClick();
    const emoteId = `${Date.now()}_${Math.random()}`;
    const myName = activePlayer?.name || 'คุณ';
    setFloatingEmotes((prev) => [...prev.slice(-3), { id: emoteId, sender: myName, emote }]);
    setTimeout(() => {
      setFloatingEmotes((prev) => prev.filter((e) => e.id !== emoteId));
    }, 2500);
  };

  const handleRematch = () => {
    sound.playClick();
    const nextMatchNum = matchNumber + 1;
    setMatchNumber(nextMatchNum);

    const freshMatch = initializeChaosRushMatch(
      baseSeed,
      playerList,
      nextMatchNum,
      matchState.recentMicrogames,
      isDebugMode ? debugGameType : undefined
    );
    freshMatch.currentRound.phaseStartedAt = Date.now();
    freshMatch.currentRound.phaseDurationMs = 3000;
    syncMatchState(() => freshMatch);
  };

  const handleDebugRestart = (type: MicrogameType) => {
    setDebugGameType(type);
    const freshMatch = initializeChaosRushMatch(baseSeed, playerList, 1, [], type);
    freshMatch.currentRound.phaseStartedAt = Date.now();
    freshMatch.currentRound.phaseDurationMs = 3000;
    setMatchState(freshMatch);
  };

  const sortedPlayers = useMemo(() => {
    return Object.values(matchState.players).sort((a, b) => b.score - a.score);
  }, [matchState.players]);

  const activePlayer = matchState.players[effectiveMyId];

  // ─── 10. Reusable Multi-player Token Component ───────────────────────
  const renderPlayerToken = (p: ChaosPlayerState, customPos?: { x: number; y: number }) => {
    const isMe = p.playerId === effectiveMyId;
    const posX = customPos ? customPos.x : isMe ? localPos.x : p.posX;
    const posY = customPos ? customPos.y : isMe ? localPos.y : p.posY;
    const theme = PLAYER_THEMES[p.playerIndex % PLAYER_THEMES.length] || PLAYER_THEMES[0];
    const isStarOwner = matchState.currentRound.microgame.type === 'STEAL_THE_STAR' && matchState.currentRound.starOwnerId === p.playerId;

    return (
      <div
        key={p.playerId}
        style={{ left: `${posX}%`, top: `${posY}%` }}
        className={`absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none transition-all duration-150 z-20 ${
          !p.isAlive ? 'opacity-40 grayscale' : ''
        }`}
      >
        {/* Name Tag */}
        <div
          className={`px-2 py-0.5 rounded-md text-[9px] font-black shadow-md border ${
            isMe ? 'bg-indigo-600 text-white border-white' : 'bg-slate-900/90 text-slate-200 border-slate-700'
          } whitespace-nowrap mb-0.5 flex items-center gap-1`}
        >
          <span>{p.name}</span>
          {isMe && <span className="text-[8px] opacity-80">(คุณ)</span>}
        </div>

        {/* Avatar Circle */}
        <div
          style={{ backgroundColor: theme.color }}
          className={`w-9 h-9 rounded-full flex items-center justify-center text-sm shadow-xl border-2 ${
            isMe ? 'border-white ring-2 ring-indigo-400 scale-110' : 'border-slate-900'
          } ${isStarOwner ? 'ring-4 ring-amber-400 animate-pulse' : ''} relative`}
        >
          <span>{!p.isAlive ? '💀' : p.avatarEmoji || theme.emoji}</span>

          {/* Golden Star over Star Owner */}
          {isStarOwner && (
            <div className="absolute -top-7 text-2xl animate-bounce drop-shadow-[0_0_10px_rgba(251,191,36,1)]">
              ⭐
            </div>
          )}

          {/* Floating Bomb Indicator */}
          {p.hasBomb && (
            <div className="absolute -top-3 -right-2 text-base animate-bounce">
              💣
            </div>
          )}

          {/* Floating Comeback / Power-up Badge */}
          {p.activeComeback && (
            <div className="absolute -bottom-2 px-1 bg-amber-500 text-slate-950 text-[7px] font-black rounded-full">
              {p.activeComeback === 'SPEED_BOOST' ? '⚡' : p.activeComeback === 'SHIELD_GUARD' ? '🛡️' : '🎯x2'}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-between p-2 sm:p-4 selection:bg-amber-500 selection:text-slate-950 font-sans select-none">
      {/* Test / Debug Bar */}
      {isDebugMode && (
        <div className="w-full max-w-4xl bg-amber-500/20 border border-amber-500/40 p-2.5 rounded-2xl mb-2 flex items-center justify-between text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-amber-400" />
            <span className="font-bold">INTERACTIVE MULTIPLAYER DEBUG</span>
            <span className="text-[10px] bg-slate-900 px-2 py-0.5 rounded font-mono">
              ⭐ Owner: {matchState.currentRound.starOwnerId || 'none'} | rem: {preciseSeconds}s | alive: {Object.values(matchState.players).filter((p) => p.isAlive).length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={debugGameType}
              onChange={(e) => handleDebugRestart(e.target.value as MicrogameType)}
              className="bg-slate-900 border border-amber-500/50 rounded-lg px-2 py-1 text-xs text-amber-300 font-bold"
            >
              {Object.keys(MICROGAMES).map((k) => (
                <option key={k} value={k}>
                  {MICROGAMES[k as MicrogameType].title}
                </option>
              ))}
            </select>
            <select
              value={debugPlayerCount}
              onChange={(e) => setDebugPlayerCount(Number(e.target.value))}
              className="bg-slate-900 border border-amber-500/50 rounded-lg px-2 py-1 text-xs text-amber-300 font-bold"
            >
              <option value={3}>3 Players</option>
              <option value={4}>4 Players</option>
              <option value={6}>6 Players</option>
            </select>
          </div>
        </div>
      )}

      {/* Top Header & Story Stage */}
      <div className="w-full max-w-4xl flex items-center justify-between bg-slate-900/90 backdrop-blur-md p-3 sm:p-4 rounded-2xl border border-slate-800 shadow-xl">
        <button
          onClick={() => navigate('/games')}
          className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 transition-colors text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> ออก
        </button>

        <div className="text-center">
          <h1 className="text-base sm:text-lg font-black text-amber-400 flex items-center justify-center gap-1.5">
            <Flame className="w-5 h-5 text-amber-500 animate-bounce" /> CHAOS RUSH 🌪️
          </h1>
          <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400 font-medium">
            <span className="px-2 py-0.5 bg-amber-500/20 text-amber-300 rounded-full border border-amber-500/30 font-bold text-[10px]">
              {matchState.currentRound.storyPhase}
            </span>
            <span>
              รอบ {matchState.currentRoundIndex + 1} / {matchState.totalRounds} • {matchState.currentRound.microgame.title}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-slate-400 font-bold uppercase">เวลา</span>
            <span
              className={`text-xl font-mono font-black ${
                remainingSeconds <= 3 && matchState.phase === 'playing'
                  ? 'text-red-400 animate-ping'
                  : 'text-amber-400'
              }`}
            >
              {matchState.currentRound.microgame.type === 'LAST_SECOND'
                ? `${preciseSeconds}s`
                : `${remainingSeconds}s`}
            </span>
          </div>
        </div>
      </div>

      {/* Live Narrative Story Alert Ticker */}
      {matchState.narrativeLog.length > 0 && (
        <div className="w-full max-w-4xl mt-2 bg-gradient-to-r from-indigo-950/80 via-slate-900/80 to-indigo-950/80 border border-indigo-500/30 px-3 py-1.5 rounded-xl text-center text-xs text-indigo-300 font-bold flex items-center justify-center gap-2 shadow-lg">
          <TrendingUp className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
          <span>{matchState.narrativeLog[0]}</span>
        </div>
      )}

      {/* Main Interactive Stage Canvas */}
      <div className="w-full max-w-4xl flex-1 flex flex-col items-center justify-center my-2 sm:my-3 relative min-h-[360px]">
        {/* Phase 0: Match Intro Screen */}
        {matchState.phase === 'match_intro' && (
          <div className="w-full max-w-lg bg-slate-900/95 border-2 border-amber-500/60 p-6 sm:p-8 rounded-3xl text-center shadow-2xl animate-fade-in space-y-4">
            <Flame className="w-16 h-16 text-amber-400 mx-auto animate-bounce" />
            <h2 className="text-3xl font-black text-amber-400">🌪️ CHAOS RUSH</h2>
            <p className="text-sm text-slate-300">ใครจะเป็นราชาแห่งความวุ่นวาย?</p>
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2 text-xs">
              <span className="font-bold text-slate-400 flex items-center justify-center gap-1">
                <Users className="w-3.5 h-3.5" /> ผู้เล่นในห้อง ({playerList.length} คน):
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                {Object.values(matchState.players).map((p) => {
                  const th = PLAYER_THEMES[p.playerIndex % PLAYER_THEMES.length];
                  return (
                    <div
                      key={p.playerId}
                      style={{ borderColor: th.color }}
                      className="p-2 bg-slate-900 rounded-xl border flex items-center gap-2 text-left"
                    >
                      <span className="text-base">{p.avatarEmoji || th.emoji}</span>
                      <span className="font-bold truncate text-xs">{p.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="text-xs text-slate-400">🏆 คะแนนสูงสุดตอนจบ = ผู้ชนะ</p>
            <div className="pt-2 text-xl font-black text-amber-400 animate-pulse">
              พร้อมไหม? กำลังเริ่มใน {countdownDisplaySec}...
            </div>
          </div>
        )}

        {/* Phase 1: 3-Second Microgame Intro & Briefing */}
        {matchState.phase === 'countdown' && (
          <div className="w-full max-w-lg bg-slate-900/95 border-2 border-amber-500/60 p-6 sm:p-8 rounded-3xl text-center shadow-2xl animate-fade-in space-y-4">
            <div className="text-5xl animate-bounce">{matchState.currentRound.microgame.emoji}</div>
            <div>
              <span className="text-xs uppercase font-bold tracking-widest text-slate-400">
                🎮 {matchState.currentRound.storyPhase} • {matchState.currentRound.narrativeStoryText}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-amber-400 mt-1">
                {matchState.currentRound.microgame.title}
              </h2>
            </div>

            <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 space-y-2 text-left text-xs sm:text-sm">
              <p className="text-slate-200 flex items-center gap-2">
                <span className="font-bold text-amber-400">🎯 เป้าหมาย:</span> {matchState.currentRound.microgame.targetGoal}
              </p>
              <p className="text-slate-200 flex items-center gap-2">
                <span className="font-bold text-indigo-400">🕹️ วิธีเล่น:</span> {matchState.currentRound.microgame.controlGuide}
              </p>
              <p className="text-slate-400 flex items-center gap-2">
                <span className="font-bold text-emerald-400">⏱️ เวลา:</span> {matchState.currentRound.durationSec} วินาที
              </p>
            </div>

            {/* Risk / Reward Double or Nothing toggle */}
            {matchState.currentRound.microgame.supportsDoubleOrNothing && (
              <button
                onClick={handleToggleDoubleOrNothing}
                className={`w-full py-2.5 px-4 rounded-2xl border-2 font-bold text-xs transition-all flex items-center justify-center gap-2 ${
                  isDoubleOrNothing
                    ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-lg shadow-amber-500/40 animate-pulse'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-amber-500'
                }`}
              >
                <Flame className="w-4 h-4" />
                {isDoubleOrNothing ? '🔥 เปิดใช้งาน: เสี่ยงแต้ม x2 (Double or Nothing)' : 'แตะเพื่อเปิด: เสี่ยงแต้ม x2'}
              </button>
            )}

            <div className="pt-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">เริ่มใน</span>
              <div className="text-5xl font-black text-amber-400 animate-ping">
                {countdownDisplaySec}
              </div>
            </div>
          </div>
        )}

        {/* Phase 2: Playing Stage Canvas */}
        {matchState.phase === 'playing' && (
          <div className="w-full h-84 sm:h-96 bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col items-center justify-between relative overflow-hidden shadow-2xl">
            {/* Top Prompt Banner */}
            <div className="w-full bg-slate-950/80 px-4 py-2 rounded-xl border border-slate-800/80 flex items-center justify-between text-xs z-10">
              <span className="font-bold text-amber-300 flex items-center gap-1.5">
                {matchState.currentRound.microgame.emoji} {matchState.currentRound.microgame.targetGoal}
              </span>
              <div className="flex items-center gap-2">
                {remainingSeconds <= 3 && (
                  <span className="px-2 py-0.5 bg-red-500 text-white font-black rounded-lg text-[10px] animate-pulse">
                    ⚠️ {remainingSeconds}s!
                  </span>
                )}
                {isDoubleOrNothing && (
                  <span className="px-2 py-0.5 bg-amber-500 text-slate-950 font-black rounded-lg text-[10px] animate-pulse">
                    🔥 x2
                  </span>
                )}
                {activePlayer?.activeComeback && (
                  <span className="px-2 py-0.5 bg-indigo-500 text-white font-bold rounded-lg text-[10px]">
                    {activePlayer.activeComeback}
                  </span>
                )}
                <span className="text-slate-400 font-mono">
                  แต้ม: <strong className="text-emerald-400">{activePlayer?.localScoreCount || 0}</strong>
                </span>
              </div>
            </div>

            {/* 01: TAP FRENZY */}
            {matchState.currentRound.microgame.type === 'TAP_FRENZY' && (
              <div className="w-full h-full relative flex items-center justify-center">
                <button
                  onClick={handleTapFrenzy}
                  style={{
                    position: 'absolute',
                    left: `${tapButtonPos.x}%`,
                    top: `${tapButtonPos.y}%`,
                  }}
                  className="w-24 h-24 bg-gradient-to-tr from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black rounded-full shadow-2xl shadow-amber-500/50 flex flex-col items-center justify-center text-xs uppercase transform -translate-x-1/2 -translate-y-1/2 active:scale-75 transition-all border-4 border-white z-30"
                >
                  <Zap className="w-8 h-8 animate-bounce fill-current" />
                  <span className="text-[11px] font-black">แตะรัวๆ! (x{localCombo})</span>
                </button>
              </div>
            )}

            {/* 02: DODGE DROP */}
            {matchState.currentRound.microgame.type === 'DODGE_DROP' && (
              <div className="w-full h-full relative overflow-hidden bg-slate-950 rounded-2xl border border-slate-800">
                {fallingHazards.map((h) => (
                  <React.Fragment key={h.id}>
                    <div
                      style={{ left: `${h.x}%`, top: `80%` }}
                      className="absolute w-12 h-12 border-2 border-dashed border-red-500/60 rounded-full transform -translate-x-1/2 -translate-y-1/2 animate-ping"
                    />
                    <div
                      style={{ left: `${h.x}%`, top: `${h.y}%` }}
                      className="absolute text-2xl transform -translate-x-1/2 -translate-y-1/2 transition-all duration-100 animate-pulse"
                    >
                      ☄️
                    </div>
                  </React.Fragment>
                ))}

                {Object.values(matchState.players).map((p) => renderPlayerToken(p))}
              </div>
            )}

            {/* 03: COLOR GRAB */}
            {matchState.currentRound.microgame.type === 'COLOR_GRAB' && (
              <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-2 relative bg-slate-950 p-2 rounded-2xl border border-slate-800">
                <div className="bg-red-500/30 border-2 border-red-500 rounded-xl flex items-center justify-center font-bold text-sm text-red-300">
                  🔴 วงกลมแดง
                </div>
                <div className="bg-blue-500/30 border-2 border-blue-500 rounded-xl flex items-center justify-center font-bold text-sm text-blue-300">
                  🟦 สี่เหลี่ยมน้ำเงิน
                </div>
                <div className="bg-emerald-500/30 border-2 border-emerald-500 rounded-xl flex items-center justify-center font-bold text-sm text-emerald-300">
                  🔺 สามเหลี่ยมเขียว
                </div>
                <div className="bg-amber-500/30 border-2 border-amber-500 rounded-xl flex items-center justify-center font-bold text-sm text-amber-300">
                  ⭐️ ดาวเหลือง
                </div>

                {Object.values(matchState.players).map((p) => renderPlayerToken(p))}
              </div>
            )}

            {/* 04: HOT POTATO */}
            {matchState.currentRound.microgame.type === 'HOT_POTATO' && (
              <div className="w-full h-full relative bg-slate-950 rounded-2xl border border-slate-800 p-2 flex flex-col items-center justify-between">
                <div className="w-full h-44 relative flex items-center justify-center">
                  {Object.values(matchState.players).map((p, idx, arr) => {
                    const angle = (idx / arr.length) * 2 * Math.PI - Math.PI / 2;
                    const cX = 50 + Math.cos(angle) * 35;
                    const cY = 50 + Math.sin(angle) * 35;
                    return renderPlayerToken(p, { x: cX, y: cY });
                  })}
                </div>

                <div className="w-full max-w-md bg-slate-900/90 p-2 rounded-xl border border-slate-800 text-center">
                  <span className="text-xs font-bold text-slate-300">
                    {activePlayer?.hasBomb ? '⚠️ คุณถือระเบิด! แตะเลือกเพื่อนเพื่อโยนใส่:' : '🛡️ คุณปลอดภัยแล้ว!'}
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mt-2">
                    {Object.values(matchState.players)
                      .filter((p) => p.playerId !== effectiveMyId)
                      .map((p) => (
                        <button
                          key={p.playerId}
                          onClick={() => handlePassBomb(p.playerId)}
                          className="p-2 bg-red-600 hover:bg-red-500 font-bold rounded-xl text-[11px] active:scale-95 shadow border border-red-400"
                        >
                          💣 โยนให้ {p.name}
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* 05: CROWD PUSH & FINAL CHAOS ARENA (Interactive Arena with Ring-Out) */}
            {(matchState.currentRound.microgame.type === 'CROWD_PUSH' || matchState.currentRound.isFinalChaos) && (
              <div className="w-full h-full relative bg-slate-950 rounded-2xl border-4 border-amber-500/40 flex items-center justify-center overflow-hidden">
                {/* Circular Arena Boundary (Center 50%, 50%, Radius 38%) */}
                <div className="w-72 h-72 rounded-full border-4 border-dashed border-amber-400/50 bg-slate-900/50 absolute flex items-center justify-center shadow-inner">
                  <span className="text-slate-700 font-black text-xs uppercase tracking-widest">
                    {matchState.currentRound.isFinalChaos ? '🔥 FINAL CHAOS ARENA' : '⚡ BATTLE RING (ชนให้ตกเวที!)'}
                  </span>
                </div>

                {Object.values(matchState.players).map((p) => renderPlayerToken(p))}
              </div>
            )}

            {/* 06: SAFE TILE */}
            {matchState.currentRound.microgame.type === 'SAFE_TILE' && (
              <div className="w-full h-full flex flex-col items-center justify-center space-y-2">
                <span className="text-xs text-slate-300 font-bold">เลือกช่องปลอดภัย (1-4):</span>
                <div className="grid grid-cols-2 gap-3 w-full max-w-xs relative">
                  {[0, 1, 2, 3].map((idx) => {
                    const isSelected = isSafeTileSelected === idx;
                    const isSafe = matchState.currentRound.targetSafeIndex === idx;
                    const playersOnThisTile = Object.values(matchState.players).filter((p) => p.chosenTile === idx);

                    return (
                      <button
                        key={idx}
                        onClick={() => handleSelectSafeTile(idx)}
                        className={`p-4 rounded-2xl font-black text-xs border-2 transition-all active:scale-95 flex flex-col items-center justify-between min-h-[85px] relative ${
                          isSelected
                            ? isSafe
                              ? 'bg-emerald-600/60 border-emerald-400 text-white shadow-emerald-500/50 shadow-lg'
                              : 'bg-red-600/60 border-red-400 text-white'
                            : 'bg-slate-950 border-slate-800 hover:border-indigo-500 text-slate-300'
                        }`}
                      >
                        <span className="font-bold">ช่อง {idx + 1}</span>

                        <div className="flex gap-1 items-center justify-center flex-wrap mt-1">
                          {playersOnThisTile.map((tp) => (
                            <span
                              key={tp.playerId}
                              style={{ backgroundColor: tp.themeColor }}
                              className="px-1.5 py-0.5 rounded-full text-[9px] text-white font-bold border border-white/50"
                            >
                              {tp.name}
                            </span>
                          ))}
                        </div>

                        {isSelected && <span className="text-[10px] mt-1">{isSafe ? '✅ ปลอดภัย' : '💥 พังทลาย'}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 07: TARGET SNAP */}
            {matchState.currentRound.microgame.type === 'TARGET_SNAP' && (
              <div className="w-full h-full flex items-center justify-center">
                <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
                  {[0, 1, 2, 3].map((idx) => {
                    const isGold = activeTargetId === idx;
                    const isFake = fakeTargetId === idx;
                    return (
                      <button
                        key={idx}
                        onClick={() => handleTargetClick(idx)}
                        className={`p-5 rounded-2xl border-2 flex flex-col items-center gap-1 active:scale-90 transition-all ${
                          isGold
                            ? 'bg-amber-500 border-amber-300 text-slate-950 shadow-2xl shadow-amber-500/60 scale-105'
                            : isFake
                            ? 'bg-red-950/60 border-red-500 text-red-400'
                            : 'bg-slate-950 border-slate-800 text-slate-500'
                        }`}
                      >
                        <Target className="w-8 h-8" />
                        <span className="text-xs font-black">
                          {isGold ? '🎯 ยิงทอง!' : isFake ? '❌ เป้าหลอก' : `เป้า ${idx + 1}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 08: MEMORY BLAST */}
            {matchState.currentRound.microgame.type === 'MEMORY_BLAST' && (
              <div className="w-full h-full flex flex-col items-center justify-center space-y-3">
                {memoryShowSequence ? (
                  <div className="text-center space-y-2">
                    <span className="text-xs font-bold text-amber-400 animate-pulse">จดจำลำดับ 4 สัญลักษณ์นี้:</span>
                    <div className="flex gap-2 justify-center text-3xl bg-slate-950 p-3 rounded-2xl border border-slate-800">
                      {(matchState.currentRound.targetSequence || [0, 1, 2, 3]).map((sIdx, i) => (
                        <span key={i} className="p-2 bg-slate-900 rounded-xl">
                          {['🔺', '🟦', '⭐', '🔴'][sIdx]}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
                    {['🔺', '🟦', '⭐', '🔴'].map((sym, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleMemoryTap(idx)}
                        className="p-4 bg-slate-950 border border-slate-800 hover:border-amber-400 rounded-2xl text-2xl active:scale-90"
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 09: RACE LINE */}
            {matchState.currentRound.microgame.type === 'RACE_LINE' && (
              <div className="w-full h-full flex flex-col items-center justify-between p-1">
                <div className="w-full bg-slate-950 rounded-2xl border border-slate-800 p-2 space-y-1.5 relative overflow-hidden">
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-2xl font-black z-10">🏁</div>

                  {Object.values(matchState.players).map((p) => {
                    const isMe = p.playerId === effectiveMyId;
                    const prog = isMe ? localRacePos : p.raceProgress || 10;
                    const th = PLAYER_THEMES[p.playerIndex % PLAYER_THEMES.length];

                    return (
                      <div key={p.playerId} className="w-full h-6 bg-slate-900/80 rounded-lg relative flex items-center px-2">
                        <span className="text-[9px] font-bold text-slate-400 w-12 truncate">{p.name}</span>
                        <div
                          style={{ left: `${prog}%`, backgroundColor: th.color }}
                          className={`absolute w-6 h-6 rounded-full flex items-center justify-center text-xs shadow-md border ${
                            isMe ? 'border-white ring-2 ring-indigo-400' : 'border-slate-800'
                          } transform -translate-x-1/2 transition-all duration-100`}
                        >
                          {p.avatarEmoji || th.emoji}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={handleRaceSprint}
                  className="w-full max-w-xs py-3.5 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black rounded-2xl text-sm shadow-xl active:scale-90 mt-1"
                >
                  🏃 วิ่งเร่งสปีด! ({localRacePos}%)
                </button>
              </div>
            )}

            {/* 10: BALANCE BREAK */}
            {matchState.currentRound.microgame.type === 'BALANCE_BREAK' && (
              <div className="w-full h-full flex flex-col items-center justify-between p-2">
                <div className="w-full max-w-md bg-slate-950 h-28 rounded-2xl border border-slate-800 relative flex flex-col items-center justify-center px-4">
                  <div className="w-full h-4 bg-slate-800 rounded-full relative">
                    <div className="w-20 h-4 bg-emerald-500/40 rounded-full absolute left-1/2 transform -translate-x-1/2" />

                    {Object.values(matchState.players).map((p) => {
                      const isMe = p.playerId === effectiveMyId;
                      const bPos = isMe ? localBalance : p.balancePos || 50;
                      const th = PLAYER_THEMES[p.playerIndex % PLAYER_THEMES.length];

                      return (
                        <div
                          key={p.playerId}
                          style={{ left: `${bPos}%`, backgroundColor: th.color }}
                          className={`absolute top-1/2 -translate-y-1/2 w-6 h-6 rounded-full shadow-lg border-2 ${
                            isMe ? 'border-white ring-2 ring-amber-400' : 'border-slate-900'
                          } transform -translate-x-1/2 flex items-center justify-center text-[10px] transition-all duration-150`}
                        >
                          {p.avatarEmoji || th.emoji}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex gap-4 w-full max-w-xs">
                  <button
                    onClick={() => setLocalBalance((b) => Math.max(0, b - 10))}
                    className="flex-1 py-3 bg-indigo-600 font-bold rounded-2xl active:scale-90 text-sm"
                  >
                    ◀ เอียงซ้าย
                  </button>
                  <button
                    onClick={() => setLocalBalance((b) => Math.min(100, b + 10))}
                    className="flex-1 py-3 bg-indigo-600 font-bold rounded-2xl active:scale-90 text-sm"
                  >
                    เอียงขวา ▶
                  </button>
                </div>
              </div>
            )}

            {/* 11: STEAL THE STAR (Interactive Star Arena with Live Stealing) */}
            {matchState.currentRound.microgame.type === 'STEAL_THE_STAR' && (
              <div className="w-full h-full relative bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-center overflow-hidden">
                {/* Unheld Star at Center */}
                {!matchState.currentRound.starOwnerId && (
                  <div
                    style={{ left: '50%', top: '50%' }}
                    className="absolute text-4xl animate-spin transform -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_0_15px_rgba(251,191,36,1)] z-10"
                  >
                    ⭐
                  </div>
                )}

                {Object.values(matchState.players).map((p) => renderPlayerToken(p))}
              </div>
            )}

            {/* 12: LAST SECOND */}
            {matchState.currentRound.microgame.type === 'LAST_SECOND' && (
              <div className="w-full h-full flex flex-col items-center justify-center space-y-4">
                <Timer className="w-16 h-16 text-amber-400 mx-auto animate-pulse" />
                <button
                  onClick={handleLastSecondStop}
                  disabled={lastSecondStopped}
                  className={`px-8 py-4 rounded-3xl font-black text-lg active:scale-95 shadow-2xl transition-all ${
                    lastSecondStopped
                      ? 'bg-slate-800 text-slate-500'
                      : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  }`}
                >
                  {lastSecondStopped
                    ? `หยุดที่: ${lastSecondValue}s!`
                    : `กดล็อกเวลา! (${preciseSeconds}s)`}
                </button>
              </div>
            )}

            {/* Bottom Movement D-Pad */}
            {['DODGE_DROP', 'COLOR_GRAB', 'CROWD_PUSH', 'STEAL_THE_STAR'].includes(
              matchState.currentRound.microgame.type
            ) && (
              <div className="grid grid-cols-3 gap-1.5 w-40 mt-1 z-30">
                <div />
                <button
                  onClick={() => handleMove(0, -15)}
                  className="p-2 bg-indigo-600 hover:bg-indigo-500 font-bold rounded-xl active:scale-95 text-xs shadow"
                >
                  ▲
                </button>
                <div />
                <button
                  onClick={() => handleMove(-15, 0)}
                  className="p-2 bg-indigo-600 hover:bg-indigo-500 font-bold rounded-xl active:scale-95 text-xs shadow"
                >
                  ◀
                </button>
                <button
                  onClick={() => handleMove(0, 15)}
                  className="p-2 bg-indigo-600 hover:bg-indigo-500 font-bold rounded-xl active:scale-95 text-xs shadow"
                >
                  ▼
                </button>
                <button
                  onClick={() => handleMove(15, 0)}
                  className="p-2 bg-indigo-600 hover:bg-indigo-500 font-bold rounded-xl active:scale-95 text-xs shadow"
                >
                  ▶
                </button>
              </div>
            )}
          </div>
        )}

        {/* Phase 3: Round Result Scoreboard */}
        {matchState.phase === 'round_result' && (
          <div className="w-full max-w-md bg-slate-900/95 border-2 border-indigo-500/50 p-6 rounded-3xl text-center shadow-2xl animate-fade-in space-y-4">
            <h2 className="text-xl font-black text-indigo-400">จบมินิเกมนี้แล้ว! 🏁</h2>
            <div className="space-y-2">
              {sortedPlayers.map((p, idx) => {
                const th = PLAYER_THEMES[p.playerIndex % PLAYER_THEMES.length];
                return (
                  <div
                    key={p.playerId}
                    style={{ borderColor: th.color }}
                    className="p-3 bg-slate-950 border rounded-2xl flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{p.avatarEmoji || th.emoji}</span>
                      <span className="font-bold">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '🎖️'} {p.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-400 font-bold">+{p.currentRoundScore} แต้ม</span>
                      <span className="text-slate-400 font-mono">({p.score} รวม)</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-slate-400 animate-pulse">กำลังโหลดมินิเกมถัดไปใน {countdownDisplaySec}s...</p>
          </div>
        )}

        {/* Phase 4: Match Result Grand Champion */}
        {matchState.phase === 'match_result' && (
          <div className="w-full max-w-md bg-slate-900/95 border-2 border-amber-500/60 p-6 rounded-3xl text-center shadow-2xl animate-fade-in space-y-4">
            <Crown className="w-16 h-16 text-amber-400 mx-auto animate-bounce" />
            <h2 className="text-2xl font-black text-amber-400">ผู้ชนะ CHAOS RUSH! 🏆</h2>
            <p className="text-lg font-bold text-white">
              👑 {sortedPlayers[0]?.name} ({sortedPlayers[0]?.score} แต้ม)
            </p>
            <div className="space-y-2">
              {sortedPlayers.map((p, idx) => (
                <div
                  key={p.playerId}
                  className="p-2.5 bg-slate-950 rounded-xl flex justify-between text-xs border border-slate-800"
                >
                  <span>
                    อันดับ {idx + 1}: {p.name}
                  </span>
                  <span className="font-bold text-amber-400">{p.score} คะแนน</span>
                </div>
              ))}
            </div>
            <button
              onClick={handleRematch}
              className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-2xl shadow-xl flex items-center justify-center gap-2 text-sm active:scale-95"
            >
              <RefreshCw className="w-4 h-4" /> แข่งใหม่รอบถัดไป!
            </button>
          </div>
        )}

        {/* Comeback Choice Modal */}
        {showComebackModal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 border-2 border-amber-500 p-6 rounded-3xl max-w-sm w-full text-center space-y-4 shadow-2xl animate-fade-in">
              <Sparkles className="w-12 h-12 text-amber-400 mx-auto animate-bounce" />
              <h3 className="text-xl font-black text-amber-400">🔥 โอกาสพลิกเกม (COMEBACK CHANCE)</h3>
              <p className="text-xs text-slate-300">คุณมีคะแนนตามหลัง เลือกโบนัสพิเศษ 1 อย่างสำหรับรอบนี้:</p>
              <div className="space-y-2">
                {COMEBACK_CHOICES.map((cb) => (
                  <button
                    key={cb.type}
                    onClick={() => handleActivateComeback(cb.type)}
                    className="w-full p-3 bg-slate-950 hover:bg-indigo-950 border border-slate-800 hover:border-amber-400 rounded-2xl text-left flex items-center justify-between text-xs active:scale-95 transition-all"
                  >
                    <div>
                      <div className="font-bold text-amber-300">{cb.label}</div>
                      <div className="text-[10px] text-slate-400">{cb.desc}</div>
                    </div>
                    <span className="text-lg">{cb.icon}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Floating Emotes */}
        {floatingEmotes.map((e) => (
          <div
            key={e.id}
            className="fixed top-24 bg-slate-900/90 border border-amber-400/50 text-white px-3 py-1.5 rounded-full font-bold shadow-2xl animate-bounce flex items-center gap-1.5 text-xs z-30"
          >
            <Smile className="w-3.5 h-3.5 text-amber-400" /> {e.sender}: {e.emote}
          </div>
        ))}
      </div>

      {/* Bottom Bar: Quick Emote Triggers */}
      <div className="w-full max-w-4xl bg-slate-900/80 backdrop-blur-md p-2 sm:p-3 rounded-2xl border border-slate-800 flex items-center gap-2 overflow-x-auto">
        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1 whitespace-nowrap">
          EMOTE:
        </span>
        {QUICK_EMOTES.map((em) => (
          <button
            key={em}
            onClick={() => sendEmote(em)}
            className="px-3 py-1.5 bg-slate-800 hover:bg-amber-500 hover:text-slate-950 border border-slate-700/50 rounded-xl text-xs font-bold whitespace-nowrap transition-all active:scale-95 text-slate-200"
          >
            {em}
          </button>
        ))}
      </div>
    </div>
  );
};
