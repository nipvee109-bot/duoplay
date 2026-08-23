import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRoomStore } from '../../store/roomStore';
import {
  LinkedMatchState,
  LinkedRole,
  generateLinkedMatch,
  computeCoopScore,
  MiniGameType,
} from '../../games/linked/linkedEngine';
import { linkedText } from '../../games/linked/linkedLocalization';
import { sound } from '../../utils/sound';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';
import {
  ArrowLeft,
  RefreshCw,
  Zap,
  Shield,
  Eye,
  Cpu,
  Radio,
  Sparkles,
  Flame,
  AlertTriangle,
  Infinity as InfinityIcon,
  CheckCircle2,
  XCircle,
  RotateCw,
  Target,
  FlaskConical,
  Lock,
  Search,
  Compass,
  Sliders,
} from 'lucide-react';

export const Linked: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const t = linkedText.th;

  const room = useRoomStore((s) => s.room);
  const myPlayerId = useRoomStore((s) => s.playerId);
  const isHost = useRoomStore((s) => s.isHost);
  const updateScores = useRoomStore((s) => s.updateScores);

  // Player IDs
  const allPlayers = useMemo(() => Object.values(room?.players || {}), [room?.players]);
  const hostPlayerId = room?.hostId || myPlayerId || 'p1';
  const guestPlayer = allPlayers.find((p) => p.playerId !== hostPlayerId);
  const guestPlayerId = guestPlayer?.playerId || 'p2';

  // Seed generation (deterministic from room ID and creation time)
  const baseSeed = useMemo(() => {
    let hash = 0;
    const str = (room?.roomId || 'linked_default_room') + (room?.createdAt || '12345');
    for (let i = 0; i < str.length; i++) {
      hash = (Math.imul(31, hash) + str.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  }, [room?.roomId, room?.createdAt]);

  const [matchNumber, setMatchNumber] = useState(1);
  const [gameMode, setGameMode] = useState<'standard' | 'endless' | 'daily'>('standard');
  const [roleInverted, setRoleInverted] = useState(false);
  const [recentPrompt, setRecentPrompt] = useState<{ sender: string; text: string } | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Initial Match State
  const [matchState, setMatchState] = useState<LinkedMatchState>(() =>
    generateLinkedMatch(baseSeed, hostPlayerId, guestPlayerId, false, 'standard', 1)
  );

  // ─── Input States for the 15 Mini-Games ─────────────────────────────
  const [operatorSequence, setOperatorSequence] = useState<number[]>([]);
  const [operatorGridPos, setOperatorGridPos] = useState<[number, number]>([0, 0]);
  const [operatorCircuitRotations, setOperatorCircuitRotations] = useState<Record<number, number>>({ 1: 0, 2: 0, 3: 0, 4: 0 });
  const [syncTapCount, setSyncTapCount] = useState<number>(0);
  const [operatorMemoryTaps, setOperatorMemoryTaps] = useState<[number, number][]>([]);
  const [operatorChemMix, setOperatorChemMix] = useState<number[]>([]);
  const [operatorBridgeMaterials, setOperatorBridgeMaterials] = useState<Record<number, string>>({});
  const [operatorLockCombination, setOperatorLockCombination] = useState<number[]>([1, 1, 1]);
  const [operatorSliders, setOperatorSliders] = useState<Record<number, number>>({ 1: 50, 2: 50, 3: 50 });

  const hostInitializedRef = useRef(false);
  const lastPromptTimestampRef = useRef<number>(0);

  // ─── 1. Firebase Real-Time State Subscription & Synchronization ──────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const statePath = `rooms/${room.roomId}/gameSpecificState/linked/state`;
    const stateRef = fb.ref(fb.db, statePath);

    // Host initializes state if not present
    if (isHost && !hostInitializedRef.current) {
      hostInitializedRef.current = true;
      fb.get(stateRef).then((snapshot: any) => {
        if (!snapshot.exists()) {
          const initialMatch = generateLinkedMatch(baseSeed, hostPlayerId, guestPlayerId, false, gameMode, matchNumber);
          fb.set(stateRef, cleanFirebasePayload(initialMatch));
          setMatchState(initialMatch);
        }
      }).catch(console.error);
    }

    // Subscribe to state changes from either player
    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = snapshot.val() as LinkedMatchState;
        if (val) {
          setMatchState(val);

          // Handle incoming prompt broadcast
          if (val.quickPrompts && val.quickPrompts.length > 0) {
            const latestPrompt = val.quickPrompts[val.quickPrompts.length - 1];
            if (latestPrompt && latestPrompt.timestamp > lastPromptTimestampRef.current) {
              lastPromptTimestampRef.current = latestPrompt.timestamp;
              const senderName = latestPrompt.senderId === myPlayerId ? 'คุณ' : (room?.players?.[latestPrompt.senderId]?.name || 'คู่หู');
              setRecentPrompt({ sender: senderName, text: latestPrompt.prompt });
              sound.playClick();
              setTimeout(() => setRecentPrompt(null), 3000);
            }
          }
        }
      }
    };

    fb.onValue(stateRef, listener);
    return () => {
      try {
        fb.off(stateRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, isHost, baseSeed, hostPlayerId, guestPlayerId, myPlayerId, room?.players, gameMode, matchNumber]);

  // Sync update helper
  const syncMatchState = useCallback((updater: (prev: LinkedMatchState) => LinkedMatchState) => {
    setMatchState((prev) => {
      const next = updater(prev);
      if (room?.roomId) {
        const fb = getSharedFirebase();
        if (fb) {
          const statePath = `rooms/${room.roomId}/gameSpecificState/linked/state`;
          const stateRef = fb.ref(fb.db, statePath);
          fb.set(stateRef, cleanFirebasePayload(next)).catch(console.error);
        }
      }
      return next;
    });
  }, [room?.roomId]);

  // ─── 2. Host Authoritative Timer ────────────────────────────────────
  useEffect(() => {
    if (!isHost || matchState.isGameOver || matchState.isVictory) return;

    const timer = setInterval(() => {
      syncMatchState((prev) => {
        if (prev.stageTimeRemaining <= 1) {
          sound.playError();
          return {
            ...prev,
            stageTimeRemaining: 0,
            isGameOver: true,
            isVictory: false,
          };
        }
        return {
          ...prev,
          stageTimeRemaining: prev.stageTimeRemaining - 1,
        };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isHost, matchState.isGameOver, matchState.isVictory, syncMatchState]);

  // ─── 3. Current Role Calculation ────────────────────────────────────
  const myRole: LinkedRole = useMemo(() => {
    if (matchState.playerRoles && myPlayerId && matchState.playerRoles[myPlayerId]) {
      return matchState.playerRoles[myPlayerId];
    }
    return isHost ? (roleInverted ? 'operator' : 'navigator') : (roleInverted ? 'navigator' : 'operator');
  }, [matchState.playerRoles, myPlayerId, isHost, roleInverted]);

  const partnerRoleName = myRole === 'navigator' ? t.roles.operator : t.roles.navigator;
  const currentStage = matchState.stages[matchState.currentStageIndex] || matchState.stages[0];

  // ─── 4. Stage Progression & Scoring ─────────────────────────────────
  const advanceStage = () => {
    sound.playSuccess();
    setFeedbackToast({ text: t.feedback.correct, type: 'success' });
    setTimeout(() => setFeedbackToast(null), 2000);

    // Reset per-mini-game state
    setOperatorSequence([]);
    setOperatorGridPos([0, 0]);
    setOperatorCircuitRotations({ 1: 0, 2: 0, 3: 0, 4: 0 });
    setSyncTapCount(0);
    setOperatorMemoryTaps([]);
    setOperatorChemMix([]);
    setOperatorBridgeMaterials({});
    setOperatorLockCombination([1, 1, 1]);
    setOperatorSliders({ 1: 50, 2: 50, 3: 50 });

    syncMatchState((prev) => {
      const nextIndex = prev.currentStageIndex + 1;
      const isComplete = nextIndex >= prev.stages.length;
      const finalScore = prev.score + 500 + prev.stageTimeRemaining * 30;

      if (isComplete && room?.roomId && updateScores) {
        const scoreRecord: Record<string, number> = {};
        allPlayers.forEach((p) => {
          scoreRecord[p.playerId] = finalScore;
        });
        updateScores(scoreRecord);
      }

      return {
        ...prev,
        currentStageIndex: isComplete ? prev.currentStageIndex : nextIndex,
        score: finalScore,
        combo: prev.combo + 1,
        perfectCount: prev.perfectCount + (prev.mistakes === 0 ? 1 : 0),
        stageTimeRemaining: isComplete ? 0 : prev.stages[nextIndex].timeLimit,
        activeModifier: isComplete ? 'NONE' : prev.stages[nextIndex].modifier,
        activeEvent: isComplete ? 'NONE' : (prev.stages[nextIndex].chaosEvent || 'NONE'),
        isVictory: isComplete,
        isGameOver: isComplete,
        streak: (prev.streak || 0) + 1,
      };
    });
  };

  const triggerMistake = (message: string) => {
    sound.playError();
    setFeedbackToast({ text: message, type: 'error' });
    setTimeout(() => setFeedbackToast(null), 2500);

    syncMatchState((prev) => ({
      ...prev,
      mistakes: prev.mistakes + 1,
      combo: 0,
      score: Math.max(0, prev.score - 100),
    }));
  };

  // ─── 5. Mini-Game Input Handlers ────────────────────────────────────

  // 01 — SIGNAL_CODE
  const handleSignalCodePress = (symbolIndex: number) => {
    sound.playClick();
    const newSeq = [...operatorSequence, symbolIndex];
    setOperatorSequence(newSeq);

    const targetSeq = currentStage.signalCode?.solutionSequence || [];
    const isMatching = newSeq.every((val, idx) => val === targetSeq[idx]);
    if (!isMatching) {
      triggerMistake(t.feedback.wrong);
      setOperatorSequence([]);
      return;
    }
    if (newSeq.length === targetSeq.length) advanceStage();
  };

  // 02 — CIRCUIT_BUILDER
  const handleRotateCircuitPiece = (pieceId: number) => {
    sound.playClick();
    const newRot = ((operatorCircuitRotations[pieceId] || 0) + 90) % 360;
    const updated = { ...operatorCircuitRotations, [pieceId]: newRot };
    setOperatorCircuitRotations(updated);

    const allAligned = Object.values(updated).every((r) => r === 0);
    if (allAligned) advanceStage();
  };

  // 03 — BLIND_MAZE
  const handleMazeMove = (dx: number, dy: number) => {
    const maze = currentStage.blindMaze;
    if (!maze) return;
    const newX = Math.min(Math.max(0, operatorGridPos[0] + dx), maze.gridSize - 1);
    const newY = Math.min(Math.max(0, operatorGridPos[1] + dy), maze.gridSize - 1);

    const hitTrap = maze.traps.some(([tx, ty]) => tx === newX && ty === newY);
    if (hitTrap) {
      triggerMistake(t.feedback.trapHit);
      setOperatorGridPos([0, 0]);
      return;
    }
    sound.playClick();
    setOperatorGridPos([newX, newY]);
    if (newX === maze.endPos[0] && newY === maze.endPos[1]) advanceStage();
  };

  // 04 — DRONE_PILOT
  const handleDroneMove = (dx: number, dy: number) => {
    const drone = currentStage.dronePilot;
    if (!drone) return;
    const newX = Math.min(Math.max(0, operatorGridPos[0] + dx), 4);
    const newY = Math.min(Math.max(0, operatorGridPos[1] + dy), 4);

    const hitObs = drone.obstacles.some(([ox, oy]) => ox === newX && oy === newY);
    if (hitObs) {
      triggerMistake('ชนสิ่งกีดขวาง! เริ่มใหม่อีกครั้ง');
      setOperatorGridPos(drone.droneStart);
      return;
    }
    sound.playClick();
    setOperatorGridPos([newX, newY]);
    if (newX === drone.targetLanding[0] && newY === drone.targetLanding[1]) advanceStage();
  };

  // 05 — TARGET_CALL
  const handleTargetShoot = (targetId: number) => {
    if (targetId === currentStage.targetCall?.correctTargetId) {
      sound.playSuccess();
      advanceStage();
    } else {
      triggerMistake('ยิงผิดเป้าหมาย!');
    }
  };

  // 06 — MEMORY_GRID
  const handleMemoryGridTap = (x: number, y: number) => {
    sound.playClick();
    const isAlready = operatorMemoryTaps.some(([tx, ty]) => tx === x && ty === y);
    if (isAlready) return;

    const newTaps = [...operatorMemoryTaps, [x, y] as [number, number]];
    setOperatorMemoryTaps(newTaps);

    const targetStars = currentStage.memoryGrid?.starredCoordinates || [];
    const isCorrectTap = targetStars.some(([sx, sy]) => sx === x && sy === y);

    if (!isCorrectTap) {
      triggerMistake(t.feedback.wrong);
      setOperatorMemoryTaps([]);
      return;
    }

    if (newTaps.length === targetStars.length) advanceStage();
  };

  // 07 — RHYTHM_SYNC
  const handleRhythmPulseTap = () => {
    sound.playSuccess();
    const newCount = syncTapCount + 1;
    setSyncTapCount(newCount);
    if (newCount >= (currentStage.rhythmSync?.targetCount || 3)) advanceStage();
  };

  // 08 — CHEMISTRY_MIX
  const handleAddChemMix = (ingId: number) => {
    sound.playClick();
    const newMix = [...operatorChemMix, ingId];
    setOperatorChemMix(newMix);

    const targetOrder = currentStage.chemistryMix?.targetMixOrder || [];
    const isMatching = newMix.every((v, i) => v === targetOrder[i]);
    if (!isMatching) {
      triggerMistake('สารเคมีไม่เสถียร! ผสมผิดสูตร');
      setOperatorChemMix([]);
      return;
    }
    if (newMix.length === targetOrder.length) advanceStage();
  };

  // 09 — SECURITY_SCAN
  const handleSecurityScanZone = (zoneId: string) => {
    sound.playClick();
    if (zoneId === currentStage.securityScan?.correctZoneId) {
      advanceStage();
    } else {
      triggerMistake('ไม่พบความผิดปกติในโซนนี้');
    }
  };

  // 10 — TILE_ASSEMBLY
  const handleTileAssemble = (tileId: number) => {
    sound.playClick();
    const newSeq = [...operatorSequence, tileId];
    setOperatorSequence(newSeq);
    const targetLayout = currentStage.tileAssembly?.targetLayout || [];
    if (newSeq.every((v, i) => v === targetLayout[i])) {
      if (newSeq.length === targetLayout.length) advanceStage();
    } else {
      triggerMistake(t.feedback.wrong);
      setOperatorSequence([]);
    }
  };

  // 11 — BRIDGE_BUILDER
  const handleBridgeSelectMaterial = (spanId: number, mat: string) => {
    sound.playClick();
    const updated = { ...operatorBridgeMaterials, [spanId]: mat };
    setOperatorBridgeMaterials(updated);

    const spans = currentStage.bridgeBuilder?.spans || [];
    const allSelected = spans.every((s) => updated[s.id] !== undefined);
    if (allSelected) {
      const allCorrect = spans.every((s) => updated[s.id] === s.targetMaterial);
      if (allCorrect) advanceStage();
      else {
        triggerMistake('โครงสร้างสะพานไม่แข็งแรง!');
        setOperatorBridgeMaterials({});
      }
    }
  };

  // 12 — LOCKPICK_LOGIC
  const handleRotateLockDial = (dialIdx: number, delta: number) => {
    sound.playClick();
    const updated = [...operatorLockCombination];
    updated[dialIdx] = Math.min(Math.max(1, updated[dialIdx] + delta), 9);
    setOperatorLockCombination(updated);

    const targetComb = currentStage.lockpickLogic?.targetCombination || [1, 2, 3];
    if (updated.every((v, i) => v === targetComb[i])) {
      advanceStage();
    }
  };

  // 13 — LOST_OBJECT
  const handleLostObjectTap = (x: number, y: number) => {
    const target = currentStage.lostObject?.hiddenCoordinates || [0, 0];
    if (target[0] === x && target[1] === y) {
      sound.playSuccess();
      advanceStage();
    } else {
      triggerMistake('ยังไม่ใช่จุดที่ซ่อนอยู่');
    }
  };

  // 14 — RISK_ROUTE
  const handleChooseRiskRoute = (isRisk: boolean) => {
    sound.playClick();
    if (isRisk) {
      const roll = Math.random();
      if (roll <= (currentStage.riskRoute?.riskSuccessRoll || 0.8)) {
        sound.playSuccess();
        advanceStage();
      } else {
        triggerMistake('ทางลัดอันตรายเกินไป! ชนกำแพงหนาม');
      }
    } else {
      advanceStage();
    }
  };

  // 15 — SYSTEM_OVERRIDE
  const handleAdjustSlider = (valveId: number, val: number) => {
    const updated = { ...operatorSliders, [valveId]: val };
    setOperatorSliders(updated);

    const valves = currentStage.systemOverride?.valves || [];
    const allBalanced = valves.every((v) => Math.abs((updated[v.id] || 0) - v.targetVal) <= 15);
    if (allBalanced) {
      advanceStage();
    }
  };

  // Quick Prompt Broadcast
  const sendPrompt = (prompt: string) => {
    sound.playClick();
    const timestamp = Date.now();
    syncMatchState((prev) => ({
      ...prev,
      quickPrompts: [
        ...(prev.quickPrompts || []).slice(-4),
        { senderId: myPlayerId || 'p1', prompt, timestamp },
      ],
    }));
  };

  // Rematch & Next Procedural Mission
  const handleRematch = (swapRole: boolean = false, nextMode: 'standard' | 'endless' | 'daily' = 'standard') => {
    sound.playClick();
    const nextMatchNum = matchNumber + 1;
    const nextInverted = swapRole ? !roleInverted : roleInverted;
    setMatchNumber(nextMatchNum);
    setRoleInverted(nextInverted);
    setGameMode(nextMode);

    const freshMatch = generateLinkedMatch(
      baseSeed,
      hostPlayerId,
      guestPlayerId,
      nextInverted,
      nextMode,
      nextMatchNum,
      matchState.recentMiniGames
    );
    syncMatchState(() => freshMatch);

    setOperatorSequence([]);
    setOperatorGridPos([0, 0]);
    setOperatorCircuitRotations({ 1: 0, 2: 0, 3: 0, 4: 0 });
    setSyncTapCount(0);
    setOperatorMemoryTaps([]);
    setOperatorChemMix([]);
    setOperatorBridgeMaterials({});
    setOperatorLockCombination([1, 1, 1]);
    setOperatorSliders({ 1: 50, 2: 50, 3: 50 });
  };

  const finalScoreResult = computeCoopScore(
    matchState.score,
    matchState.stageTimeRemaining,
    matchState.mistakes,
    matchState.combo,
    matchState.perfectCount
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-between p-3 sm:p-4 selection:bg-indigo-500 selection:text-white">
      {/* Top Header Bar */}
      <div className="w-full max-w-4xl flex items-center justify-between bg-slate-900/80 backdrop-blur-md p-3 sm:p-4 rounded-2xl border border-slate-800 shadow-lg">
        <button
          onClick={() => navigate('/games')}
          className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 transition-colors text-xs sm:text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> {t.hud.exit}
        </button>

        <div className="text-center">
          <h1 className="text-sm sm:text-lg font-black tracking-wider text-indigo-400 flex items-center justify-center gap-2">
            <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400 animate-pulse" /> {matchState.mission.title}
          </h1>
          <p className="text-[10px] sm:text-xs text-slate-400">
            {t.hud.miniGameProgress} {matchState.currentStageIndex + 1} / {matchState.stages.length} • {currentStage.title}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-slate-400">{t.hud.timer}</span>
            <span
              className={`text-base sm:text-lg font-mono font-bold ${
                matchState.stageTimeRemaining <= 5 ? 'text-red-500 animate-ping' : 'text-amber-400'
              }`}
            >
              {matchState.stageTimeRemaining}s
            </span>
          </div>
        </div>
      </div>

      {/* Mission & Modifier Badges Bar */}
      <div className="w-full max-w-4xl mt-2 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-indigo-950/40 rounded-xl border border-indigo-500/30 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          {myRole === 'navigator' ? (
            <span className="flex items-center gap-1 px-2.5 py-1 bg-sky-500/20 text-sky-300 border border-sky-400/40 rounded-lg font-bold uppercase tracking-wider">
              <Eye className="w-3.5 h-3.5" /> {t.roles.navigator}
            </span>
          ) : (
            <span className="flex items-center gap-1 px-2.5 py-1 bg-amber-500/20 text-amber-300 border border-amber-400/40 rounded-lg font-bold uppercase tracking-wider">
              <Cpu className="w-3.5 h-3.5" /> {t.roles.operator}
            </span>
          )}

          <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-400/40 rounded-md font-mono text-[10px]">
            หมวดหมู่: {currentStage.category}
          </span>

          {currentStage.modifier !== 'NONE' && (
            <span className="px-2 py-0.5 bg-purple-500/20 text-purple-300 border border-purple-400/40 rounded-md font-mono text-[10px] flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 text-purple-400" /> {t.modifiers[currentStage.modifier]}
            </span>
          )}

          {currentStage.chaosEvent && currentStage.chaosEvent !== 'NONE' && (
            <span className="px-2 py-0.5 bg-rose-500/20 text-rose-300 border border-rose-400/40 rounded-md font-mono text-[10px] flex items-center gap-1 animate-pulse">
              <Flame className="w-3 h-3 text-rose-400" /> {t.chaosEvents[currentStage.chaosEvent]}
            </span>
          )}
        </div>

        <div className="text-[11px] text-slate-400 flex items-center gap-2">
          <span>{t.roles.partner}:</span>
          <span className="font-semibold text-slate-200">{partnerRoleName}</span>
          {matchState.streak ? (
            <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 rounded-md font-bold">
              🔥 {t.feedback.streak} {matchState.streak}
            </span>
          ) : null}
        </div>
      </div>

      {/* Main Interactive Canvas Area */}
      <div className="w-full max-w-4xl flex-1 flex flex-col items-center justify-center my-3">
        {matchState.isGameOver ? (
          /* Victory / Defeat Screen */
          <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 p-6 rounded-3xl text-center shadow-2xl animate-fade-in">
            {matchState.isVictory ? (
              <div className="space-y-3">
                <div className="w-16 h-16 bg-emerald-500/20 border border-emerald-500/40 rounded-full flex items-center justify-center mx-auto text-emerald-400">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-black text-emerald-400">{t.results.victoryTitle}</h2>
                <p className="text-xs text-slate-300">{t.results.victorySubtitle}</p>
                <div className="grid grid-cols-2 gap-3 bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                  <div>
                    <span className="text-xs text-slate-400">{t.results.teamScore}</span>
                    <p className="text-xl font-bold text-white">{finalScoreResult.finalScore}</p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400">{t.results.coopRating}</span>
                    <p className="text-base font-bold text-indigo-400">{t.results.ratings[finalScoreResult.rating]}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-16 h-16 bg-red-500/20 border border-red-500/40 rounded-full flex items-center justify-center mx-auto text-red-400">
                  <Flame className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-black text-red-400">{t.results.defeatTitle}</h2>
                <p className="text-xs text-slate-300">{t.results.defeatSubtitle}</p>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2">
              <button
                onClick={() => handleRematch(true, 'standard')}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition-transform active:scale-95 text-sm"
              >
                <RefreshCw className="w-4 h-4" /> {t.results.nextMission}
              </button>
              <button
                onClick={() => handleRematch(false, 'endless')}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 font-semibold rounded-2xl border border-slate-700 flex items-center justify-center gap-2 text-xs"
              >
                <InfinityIcon className="w-4 h-4" /> {t.results.endlessMode}
              </button>
            </div>
          </div>
        ) : (
          /* Live Asymmetrical Puzzle Panels */
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {/* Left Panel: Information Blueprint (Navigator) */}
            <div
              className={`p-4 sm:p-5 rounded-3xl border transition-all ${
                myRole === 'navigator'
                  ? 'bg-slate-900 border-sky-500/40 shadow-xl shadow-sky-950/30 ring-1 ring-sky-500/20'
                  : 'bg-slate-950/60 border-slate-800/80 opacity-60'
              }`}
            >
              <div className="flex items-center gap-2 text-sky-400 font-bold mb-3 text-sm">
                <Eye className="w-4 h-4" /> {t.roleDescriptions.navigatorTitle}
              </div>

              {myRole === 'navigator' ? (
                <div className="space-y-3">
                  {/* 01 — SIGNAL_CODE */}
                  {currentStage.miniGameType === 'SIGNAL_CODE' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.SIGNAL_CODE.guide}</p>
                      <div className="grid grid-cols-2 gap-2">
                        {currentStage.signalCode?.solutionSequence.map((idx, step) => (
                          <div key={step} className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                            <span className="text-xs font-mono text-slate-400">{t.hud.step} {step + 1}</span>
                            <span className="text-xs font-bold px-2 py-0.5 rounded" style={{ color: currentStage.signalCode?.targetColors[idx] }}>
                              {currentStage.signalCode?.targetSymbols[idx]}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 02 — CIRCUIT_BUILDER */}
                  {currentStage.miniGameType === 'CIRCUIT_BUILDER' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300 font-bold text-amber-300">{currentStage.circuitBuilder?.connections}</p>
                      <p className="text-xs text-slate-400">บอกให้ผู้ควบคุมหมุนชิ้นส่วนทุกชิ้นให้หงายขึ้นด้านบน (0°)</p>
                    </div>
                  )}

                  {/* 03 — BLIND_MAZE */}
                  {currentStage.miniGameType === 'BLIND_MAZE' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.BLIND_MAZE.guide}</p>
                      <div className="grid grid-cols-5 gap-1.5 w-44 h-44 mx-auto p-2 bg-slate-950 border border-slate-800 rounded-xl">
                        {Array.from({ length: 25 }).map((_, idx) => {
                          const x = idx % 5;
                          const y = Math.floor(idx / 5);
                          const isSafe = currentStage.blindMaze?.safePath.some(([sx, sy]) => sx === x && sy === y);
                          const isTrap = currentStage.blindMaze?.traps.some(([tx, ty]) => tx === x && ty === y);
                          return (
                            <div
                              key={idx}
                              className={`rounded flex items-center justify-center text-[10px] font-mono ${
                                isSafe ? 'bg-emerald-500/30 border border-emerald-400/50 text-emerald-300' : isTrap ? 'bg-red-500/30 border border-red-400/50 text-red-400' : 'bg-slate-900 border border-slate-800'
                              }`}
                            >
                              {x},{y}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 04 — DRONE_PILOT */}
                  {currentStage.miniGameType === 'DRONE_PILOT' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300 font-bold text-sky-300">นำทางโดรนหลบสิ่งกีดขวางสีแดง:</p>
                      <div className="grid grid-cols-5 gap-1.5 w-44 h-44 mx-auto p-2 bg-slate-950 border border-slate-800 rounded-xl">
                        {Array.from({ length: 25 }).map((_, idx) => {
                          const x = idx % 5;
                          const y = Math.floor(idx / 5);
                          const isLanding = currentStage.dronePilot?.targetLanding[0] === x && currentStage.dronePilot?.targetLanding[1] === y;
                          const isObs = currentStage.dronePilot?.obstacles.some(([ox, oy]) => ox === x && oy === y);
                          return (
                            <div key={idx} className={`rounded flex items-center justify-center text-[10px] ${isLanding ? 'bg-emerald-500/40 text-emerald-300 font-bold' : isObs ? 'bg-red-500/40 text-red-400 font-bold' : 'bg-slate-900 border border-slate-800'}`}>
                              {isLanding ? '🏁' : isObs ? '⛔' : `${x},${y}`}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 05 — TARGET_CALL */}
                  {currentStage.miniGameType === 'TARGET_CALL' && (
                    <div className="space-y-3 text-center py-4">
                      <p className="text-xs text-slate-300">{t.miniGames.TARGET_CALL.guide}</p>
                      <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl">
                        <span className="text-lg font-black text-amber-400">{currentStage.targetCall?.clueText}</span>
                      </div>
                    </div>
                  )}

                  {/* 06 — MEMORY_GRID */}
                  {currentStage.miniGameType === 'MEMORY_GRID' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.MEMORY_GRID.guide}</p>
                      <div className="grid grid-cols-4 gap-2 w-44 h-44 mx-auto p-2 bg-slate-950 border border-slate-800 rounded-xl">
                        {Array.from({ length: 16 }).map((_, idx) => {
                          const x = idx % 4;
                          const y = Math.floor(idx / 4);
                          const isStar = currentStage.memoryGrid?.starredCoordinates.some(([sx, sy]) => sx === x && sy === y);
                          return (
                            <div key={idx} className={`rounded flex items-center justify-center text-xs ${isStar ? 'bg-amber-500/40 text-amber-300 font-bold' : 'bg-slate-900 border border-slate-800'}`}>
                              {isStar ? '⭐' : ''}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 07 — RHYTHM_SYNC */}
                  {currentStage.miniGameType === 'RHYTHM_SYNC' && (
                    <div className="text-center py-6 space-y-2">
                      <p className="text-sm font-bold text-sky-300">{t.miniGames.RHYTHM_SYNC.guide}</p>
                      <p className="text-base font-mono font-bold text-amber-400 tracking-widest">{currentStage.rhythmSync?.bpmPattern}</p>
                    </div>
                  )}

                  {/* 08 — CHEMISTRY_MIX */}
                  {currentStage.miniGameType === 'CHEMISTRY_MIX' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.CHEMISTRY_MIX.guide}</p>
                      <div className="space-y-1.5">
                        {currentStage.chemistryMix?.targetMixOrder.map((ingId, idx) => {
                          const ing = currentStage.chemistryMix?.ingredients.find((i) => i.id === ingId);
                          return (
                            <div key={idx} className="p-2 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                              <span>หยดที่ {idx + 1}:</span>
                              <span className="font-bold" style={{ color: ing?.color }}>{ing?.name}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 09 — SECURITY_SCAN */}
                  {currentStage.miniGameType === 'SECURITY_SCAN' && (
                    <div className="space-y-3 py-4 text-center">
                      <p className="text-xs text-slate-300">{t.miniGames.SECURITY_SCAN.guide}</p>
                      <div className="p-4 bg-rose-950/40 border border-rose-500/40 rounded-2xl text-rose-300 font-bold text-sm">
                        {currentStage.securityScan?.hint}
                      </div>
                    </div>
                  )}

                  {/* 10 — TILE_ASSEMBLY */}
                  {currentStage.miniGameType === 'TILE_ASSEMBLY' && (
                    <div className="space-y-2 text-center py-4">
                      <p className="text-xs text-slate-300">{t.miniGames.TILE_ASSEMBLY.guide}</p>
                      <div className="flex justify-center gap-2">
                        {currentStage.tileAssembly?.targetLayout.map((num) => (
                          <div key={num} className="w-10 h-10 bg-indigo-600 font-black rounded-xl flex items-center justify-center text-sm">
                            {num}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 11 — BRIDGE_BUILDER */}
                  {currentStage.miniGameType === 'BRIDGE_BUILDER' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300 font-bold text-amber-300">{currentStage.bridgeBuilder?.rules}</p>
                    </div>
                  )}

                  {/* 12 — LOCKPICK_LOGIC */}
                  {currentStage.miniGameType === 'LOCKPICK_LOGIC' && (
                    <div className="space-y-2 text-center py-4">
                      <p className="text-xs text-slate-300">{t.miniGames.LOCKPICK_LOGIC.guide}</p>
                      <div className="flex justify-center gap-3 font-mono text-lg font-bold text-amber-400">
                        {currentStage.lockpickLogic?.targetCombination.map((num, i) => (
                          <span key={i} className="p-2 bg-slate-950 border border-slate-800 rounded-xl">
                            {currentStage.lockpickLogic?.directions[i] === 'left' ? '⬅️' : '➡️'} {num}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 13 — LOST_OBJECT */}
                  {currentStage.miniGameType === 'LOST_OBJECT' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.LOST_OBJECT.guide}</p>
                      <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1 text-xs text-sky-300">
                        {currentStage.lostObject?.clues.map((c, i) => (
                          <p key={i}>• {c}</p>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 14 — RISK_ROUTE */}
                  {currentStage.miniGameType === 'RISK_ROUTE' && (
                    <div className="space-y-2 text-center py-4">
                      <p className="text-xs text-slate-300">{t.miniGames.RISK_ROUTE.guide}</p>
                      <p className="text-xs text-amber-400">ทางลัดมีโอกาสสำเร็จ 80% และได้โบนัสคะแนน x2</p>
                    </div>
                  )}

                  {/* 15 — SYSTEM_OVERRIDE */}
                  {currentStage.miniGameType === 'SYSTEM_OVERRIDE' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.SYSTEM_OVERRIDE.guide}</p>
                      <div className="space-y-1.5">
                        {currentStage.systemOverride?.valves.map((v) => (
                          <div key={v.id} className="p-2 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                            <span>{v.name}:</span>
                            <span className="font-mono font-bold text-amber-400">เป้าหมาย: {v.targetVal}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-44 flex flex-col items-center justify-center text-center text-slate-500 text-xs italic">
                  <Shield className="w-8 h-8 mb-2 opacity-40" />
                  {t.roleDescriptions.navigatorRestricted}
                </div>
              )}
            </div>

            {/* Right Panel: Control Console (Operator) */}
            <div
              className={`p-4 sm:p-5 rounded-3xl border transition-all ${
                myRole === 'operator'
                  ? 'bg-slate-900 border-amber-500/40 shadow-xl shadow-amber-950/30 ring-1 ring-amber-500/20'
                  : 'bg-slate-950/60 border-slate-800/80 opacity-60'
              }`}
            >
              <div className="flex items-center gap-2 text-amber-400 font-bold mb-3 text-sm">
                <Cpu className="w-4 h-4" /> {t.roleDescriptions.operatorTitle}
              </div>

              {myRole === 'operator' ? (
                <div className="space-y-3">
                  {/* 01 — SIGNAL_CODE */}
                  {currentStage.miniGameType === 'SIGNAL_CODE' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.SIGNAL_CODE.operator}</p>
                      <div className="grid grid-cols-2 gap-2">
                        {currentStage.signalCode?.targetSymbols.map((sym, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleSignalCodePress(idx)}
                            className="p-3.5 bg-slate-950 hover:bg-slate-800 active:scale-95 border border-slate-800 rounded-2xl text-xs font-bold transition-all shadow-md"
                            style={{ borderColor: currentStage.signalCode?.targetColors[idx] }}
                          >
                            {sym}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 02 — CIRCUIT_BUILDER */}
                  {currentStage.miniGameType === 'CIRCUIT_BUILDER' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.CIRCUIT_BUILDER.operator}</p>
                      <div className="grid grid-cols-2 gap-2">
                        {currentStage.circuitBuilder?.grid.map((piece) => (
                          <button
                            key={piece.id}
                            onClick={() => handleRotateCircuitPiece(piece.id)}
                            className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col items-center justify-center gap-1 active:scale-95"
                          >
                            <RotateCw className="w-4 h-4 text-indigo-400" />
                            <span className="text-xs font-mono text-slate-300">ชิ้นที่ {piece.id}: {operatorCircuitRotations[piece.id]}°</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 03 — BLIND_MAZE */}
                  {currentStage.miniGameType === 'BLIND_MAZE' && (
                    <div className="space-y-2 text-center">
                      <p className="text-xs text-slate-300">{t.hud.position}: ({operatorGridPos[0]}, {operatorGridPos[1]})</p>
                      <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
                        <div />
                        <button onClick={() => handleMazeMove(0, -1)} className="p-2.5 bg-indigo-600 hover:bg-indigo-500 font-bold rounded-xl active:scale-95 text-xs">{t.hud.up}</button>
                        <div />
                        <button onClick={() => handleMazeMove(-1, 0)} className="p-2.5 bg-indigo-600 hover:bg-indigo-500 font-bold rounded-xl active:scale-95 text-xs">{t.hud.left}</button>
                        <button onClick={() => handleMazeMove(0, 1)} className="p-2.5 bg-indigo-600 hover:bg-indigo-500 font-bold rounded-xl active:scale-95 text-xs">{t.hud.down}</button>
                        <button onClick={() => handleMazeMove(1, 0)} className="p-2.5 bg-indigo-600 hover:bg-indigo-500 font-bold rounded-xl active:scale-95 text-xs">{t.hud.right}</button>
                      </div>
                    </div>
                  )}

                  {/* 04 — DRONE_PILOT */}
                  {currentStage.miniGameType === 'DRONE_PILOT' && (
                    <div className="space-y-2 text-center">
                      <p className="text-xs text-slate-300">พิกัดโดรน: ({operatorGridPos[0]}, {operatorGridPos[1]})</p>
                      <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
                        <div />
                        <button onClick={() => handleDroneMove(0, -1)} className="p-2.5 bg-sky-600 hover:bg-sky-500 font-bold rounded-xl active:scale-95 text-xs">{t.hud.up}</button>
                        <div />
                        <button onClick={() => handleDroneMove(-1, 0)} className="p-2.5 bg-sky-600 hover:bg-sky-500 font-bold rounded-xl active:scale-95 text-xs">{t.hud.left}</button>
                        <button onClick={() => handleDroneMove(0, 1)} className="p-2.5 bg-sky-600 hover:bg-sky-500 font-bold rounded-xl active:scale-95 text-xs">{t.hud.down}</button>
                        <button onClick={() => handleDroneMove(1, 0)} className="p-2.5 bg-sky-600 hover:bg-sky-500 font-bold rounded-xl active:scale-95 text-xs">{t.hud.right}</button>
                      </div>
                    </div>
                  )}

                  {/* 05 — TARGET_CALL */}
                  {currentStage.miniGameType === 'TARGET_CALL' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.TARGET_CALL.operator}</p>
                      <div className="grid grid-cols-2 gap-2">
                        {currentStage.targetCall?.targets.map((tgt) => (
                          <button
                            key={tgt.id}
                            onClick={() => handleTargetShoot(tgt.id)}
                            className="p-4 bg-slate-950 hover:bg-slate-800 active:scale-95 border border-slate-800 rounded-2xl flex items-center justify-center gap-2 text-sm font-bold shadow-md"
                            style={{ borderColor: tgt.color }}
                          >
                            <Target className="w-4 h-4" /> {tgt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 06 — MEMORY_GRID */}
                  {currentStage.miniGameType === 'MEMORY_GRID' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.MEMORY_GRID.operator}</p>
                      <div className="grid grid-cols-4 gap-2 w-44 h-44 mx-auto p-2 bg-slate-950 border border-slate-800 rounded-xl">
                        {Array.from({ length: 16 }).map((_, idx) => {
                          const x = idx % 4;
                          const y = Math.floor(idx / 4);
                          const isTapped = operatorMemoryTaps.some(([tx, ty]) => tx === x && ty === y);
                          return (
                            <button
                              key={idx}
                              onClick={() => handleMemoryGridTap(x, y)}
                              className={`rounded flex items-center justify-center text-xs active:scale-90 transition-all ${
                                isTapped ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 border border-slate-800 hover:bg-slate-800'
                              }`}
                            >
                              {isTapped ? '⭐' : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 07 — RHYTHM_SYNC */}
                  {currentStage.miniGameType === 'RHYTHM_SYNC' && (
                    <div className="text-center py-6 space-y-3">
                      <p className="text-xs text-slate-300">{t.miniGames.RHYTHM_SYNC.operator}</p>
                      <button
                        onClick={handleRhythmPulseTap}
                        className="w-24 h-24 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-full shadow-lg shadow-amber-500/30 active:scale-90 transition-all text-xs uppercase tracking-wider mx-auto"
                      >
                        {t.hud.pulseTap} ({syncTapCount}/{currentStage.rhythmSync?.targetCount || 3})
                      </button>
                    </div>
                  )}

                  {/* 08 — CHEMISTRY_MIX */}
                  {currentStage.miniGameType === 'CHEMISTRY_MIX' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.CHEMISTRY_MIX.operator}</p>
                      <div className="grid grid-cols-3 gap-2">
                        {currentStage.chemistryMix?.ingredients.map((ing) => (
                          <button
                            key={ing.id}
                            onClick={() => handleAddChemMix(ing.id)}
                            className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex flex-col items-center gap-1 active:scale-95"
                          >
                            <FlaskConical className="w-5 h-5" style={{ color: ing.color }} />
                            <span className="text-[10px] font-bold text-slate-300">{ing.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 09 — SECURITY_SCAN */}
                  {currentStage.miniGameType === 'SECURITY_SCAN' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.SECURITY_SCAN.operator}</p>
                      <div className="grid grid-cols-2 gap-2">
                        {currentStage.securityScan?.zones.map((zone) => (
                          <button
                            key={zone.id}
                            onClick={() => handleSecurityScanZone(zone.id)}
                            className="p-3.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-bold active:scale-95"
                          >
                            🔍 {zone.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 10 — TILE_ASSEMBLY */}
                  {currentStage.miniGameType === 'TILE_ASSEMBLY' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.TILE_ASSEMBLY.operator}</p>
                      <div className="flex justify-center gap-2">
                        {currentStage.tileAssembly?.initialScramble.map((num) => (
                          <button
                            key={num}
                            onClick={() => handleTileAssemble(num)}
                            className="w-12 h-12 bg-slate-950 border border-slate-800 hover:bg-slate-800 text-amber-400 font-black rounded-xl active:scale-90 text-sm"
                          >
                            {num}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 11 — BRIDGE_BUILDER */}
                  {currentStage.miniGameType === 'BRIDGE_BUILDER' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.BRIDGE_BUILDER.operator}</p>
                      <div className="space-y-1.5">
                        {currentStage.bridgeBuilder?.spans.map((s) => (
                          <div key={s.id} className="p-2 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                            <span>ช่วงที่ {s.id}:</span>
                            <div className="flex gap-1">
                              {['wood', 'steel', 'rope'].map((mat) => (
                                <button
                                  key={mat}
                                  onClick={() => handleBridgeSelectMaterial(s.id, mat)}
                                  className={`px-2 py-1 rounded text-[10px] font-bold ${
                                    operatorBridgeMaterials[s.id] === mat ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                                  }`}
                                >
                                  {mat === 'wood' ? 'ไม้' : mat === 'steel' ? 'เหล็ก' : 'เชือก'}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 12 — LOCKPICK_LOGIC */}
                  {currentStage.miniGameType === 'LOCKPICK_LOGIC' && (
                    <div className="space-y-2 text-center">
                      <p className="text-xs text-slate-300">{t.miniGames.LOCKPICK_LOGIC.operator}</p>
                      <div className="flex justify-center gap-3">
                        {operatorLockCombination.map((num, i) => (
                          <div key={i} className="flex flex-col items-center gap-1">
                            <button onClick={() => handleRotateLockDial(i, 1)} className="p-1 bg-slate-800 rounded">▲</button>
                            <span className="text-lg font-mono font-bold text-white px-3 py-1 bg-slate-950 border border-slate-800 rounded-lg">{num}</span>
                            <button onClick={() => handleRotateLockDial(i, -1)} className="p-1 bg-slate-800 rounded">▼</button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 13 — LOST_OBJECT */}
                  {currentStage.miniGameType === 'LOST_OBJECT' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.LOST_OBJECT.operator}</p>
                      <div className="grid grid-cols-4 gap-2 w-44 h-44 mx-auto p-2 bg-slate-950 border border-slate-800 rounded-xl">
                        {Array.from({ length: 16 }).map((_, idx) => {
                          const x = idx % 4;
                          const y = Math.floor(idx / 4);
                          return (
                            <button
                              key={idx}
                              onClick={() => handleLostObjectTap(x, y)}
                              className="bg-slate-900 border border-slate-800 hover:bg-indigo-600/40 rounded flex items-center justify-center text-xs active:scale-90"
                            >
                              📦
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 14 — RISK_ROUTE */}
                  {currentStage.miniGameType === 'RISK_ROUTE' && (
                    <div className="space-y-3 py-4 text-center">
                      <p className="text-xs text-slate-300">{t.miniGames.RISK_ROUTE.operator}</p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleChooseRiskRoute(false)}
                          className="p-3 bg-emerald-950/60 border border-emerald-500/40 hover:bg-emerald-900/60 rounded-2xl text-xs font-bold text-emerald-300 active:scale-95"
                        >
                          {t.hud.safeOption}
                        </button>
                        <button
                          onClick={() => handleChooseRiskRoute(true)}
                          className="p-3 bg-amber-950/60 border border-amber-500/40 hover:bg-amber-900/60 rounded-2xl text-xs font-bold text-amber-300 active:scale-95"
                        >
                          {t.hud.riskOption}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 15 — SYSTEM_OVERRIDE */}
                  {currentStage.miniGameType === 'SYSTEM_OVERRIDE' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300">{t.miniGames.SYSTEM_OVERRIDE.operator}</p>
                      <div className="space-y-2">
                        {currentStage.systemOverride?.valves.map((v) => (
                          <div key={v.id} className="p-2 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                            <div className="flex justify-between text-xs">
                              <span>{v.name}</span>
                              <span className="font-mono font-bold text-indigo-400">{operatorSliders[v.id] || 50}%</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={operatorSliders[v.id] || 50}
                              onChange={(e) => handleAdjustSlider(v.id, Number(e.target.value))}
                              className="w-full accent-indigo-500"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-44 flex flex-col items-center justify-center text-center text-slate-500 text-xs italic">
                  <Shield className="w-8 h-8 mb-2 opacity-40" />
                  {t.roleDescriptions.operatorLocked}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Floating Prompt Notification */}
      {recentPrompt && (
        <div className="fixed bottom-20 sm:bottom-24 bg-indigo-600 text-white px-4 py-1.5 rounded-full font-bold shadow-2xl animate-bounce flex items-center gap-2 border border-indigo-400 text-xs sm:text-sm z-30">
          <Radio className="w-3.5 h-3.5 animate-ping" /> {recentPrompt.sender}: {recentPrompt.text}
        </div>
      )}

      {/* Feedback Toast */}
      {feedbackToast && (
        <div
          className={`fixed top-20 px-4 py-2 rounded-2xl font-bold shadow-2xl flex items-center gap-2 text-xs sm:text-sm z-40 border animate-fade-in ${
            feedbackToast.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-400'
              : 'bg-red-600 text-white border-red-400'
          }`}
        >
          {feedbackToast.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
          {feedbackToast.text}
        </div>
      )}

      {/* Quick Communication Prompt Bar (Bottom) */}
      <div className="w-full max-w-4xl bg-slate-900/80 backdrop-blur-md p-2 sm:p-3 rounded-2xl border border-slate-800 flex items-center gap-1.5 sm:gap-2 overflow-x-auto">
        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1 whitespace-nowrap">
          {t.hud.quickPromptsTitle}
        </span>
        {t.quickPrompts.map((p) => (
          <button
            key={p}
            onClick={() => sendPrompt(p)}
            className="px-2.5 py-1 sm:px-3 sm:py-1.5 bg-slate-800 hover:bg-indigo-600/40 border border-slate-700/50 rounded-xl text-xs font-semibold whitespace-nowrap transition-all active:scale-95 text-slate-200"
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
};
