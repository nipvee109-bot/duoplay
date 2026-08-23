import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { sound } from '../../utils/sound';
import {
  Moon,
  Sun,
  Shield,
  Eye,
  Skull,
  Award,
  Vote,
  RotateCcw,
  Lock,
  Sparkles,
  Crosshair,
  HeartPulse,
  FlaskConical,
  CheckCircle2,
  Clock,
  MessageSquare,
  AlertTriangle,
  Users,
} from 'lucide-react';
import { normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';

export type WerewolfRole = 'werewolf' | 'seer' | 'bodyguard' | 'witch' | 'hunter' | 'villager';

export type WerewolfPhase =
  | 'role_reveal'
  | 'night'
  | 'day_announcement'
  | 'discussion'
  | 'day_vote'
  | 'game_over';

export type WerewolfNightStep = 'wolf_action' | 'seer_action' | 'bodyguard_action' | 'resolve';

export interface WerewolfPublicState {
  phase: WerewolfPhase;
  nightStep: WerewolfNightStep;
  dayCount: number;
  phaseStartedAt: number;
  phaseDuration: number;
  alivePlayers: Record<string, boolean>;
  nightDeaths: string[];
  dayExecuted: string | null;
  winner: 'villagers' | 'werewolves' | null;
  publicVotes: Record<string, string>;
  finalRoles?: Record<string, WerewolfRole>;
  revision: number;
  phaseTransitionId?: string;
  updatedAt: number;
}

export interface SeerInspectionRecord {
  targetId: string;
  targetName: string;
  role: WerewolfRole;
  isWerewolf: boolean;
  round: number;
}

export interface WerewolfPrivateState {
  playerId: string;
  role: WerewolfRole;
  fellowWerewolves?: string[];
  seerResults?: Record<string, SeerInspectionRecord>;
  nightAction?: {
    wolfVote?: string;
    guardTarget?: string;
    submittedAt?: number;
  };
  hasSubmittedNightAction?: boolean;
  updatedAt: number;
}

export function normalizePublicState(raw: any): WerewolfPublicState {
  return {
    phase: raw?.phase || 'role_reveal',
    nightStep: raw?.nightStep || 'wolf_action',
    dayCount: Number(raw?.dayCount) || 1,
    phaseStartedAt: Number(raw?.phaseStartedAt) || Date.now(),
    phaseDuration: Number(raw?.phaseDuration) || 15,
    alivePlayers: raw?.alivePlayers || {},
    nightDeaths: Array.isArray(raw?.nightDeaths)
      ? raw.nightDeaths
      : raw?.nightDeaths && typeof raw.nightDeaths === 'object'
      ? Object.values(raw.nightDeaths)
      : [],
    dayExecuted: raw?.dayExecuted || null,
    winner: raw?.winner || null,
    publicVotes: raw?.publicVotes || {},
    finalRoles: raw?.finalRoles || undefined,
    revision: Number(raw?.revision) || 0,
    phaseTransitionId: raw?.phaseTransitionId || undefined,
    updatedAt: Number(raw?.updatedAt) || Date.now(),
  };
}

export function normalizePrivateState(raw: any): WerewolfPrivateState | null {
  if (!raw) return null;
  return {
    playerId: raw.playerId || '',
    role: raw.role || 'villager',
    fellowWerewolves: Array.isArray(raw.fellowWerewolves)
      ? raw.fellowWerewolves
      : raw.fellowWerewolves && typeof raw.fellowWerewolves === 'object'
      ? Object.values(raw.fellowWerewolves)
      : [],
    seerResults: raw.seerResults || {},
    nightAction: raw.nightAction || {},
    hasSubmittedNightAction: Boolean(raw.hasSubmittedNightAction),
    updatedAt: Number(raw.updatedAt) || Date.now(),
  };
}

export function buildRoleComposition(playerCount: number): WerewolfRole[] {
  const count = Math.max(3, Math.min(8, playerCount));
  if (count === 3) return ['werewolf', 'seer', 'bodyguard'];
  if (count === 4) return ['werewolf', 'seer', 'bodyguard', 'villager'];
  if (count === 5) return ['werewolf', 'seer', 'bodyguard', 'villager', 'villager'];
  if (count === 6) return ['werewolf', 'werewolf', 'seer', 'bodyguard', 'villager', 'villager'];
  if (count === 7) return ['werewolf', 'werewolf', 'seer', 'bodyguard', 'villager', 'villager', 'villager'];
  return ['werewolf', 'werewolf', 'seer', 'bodyguard', 'villager', 'villager', 'villager', 'villager'];
}

const ROLE_CONFIG: Record<
  WerewolfRole,
  { name: string; icon: string; team: string; teamColor: string; desc: string; ability: string; bg: string }
> = {
  werewolf: {
    name: 'มนุษย์หมาป่า (Werewolf)',
    icon: '🐺',
    team: 'ฝ่ายหมาป่า',
    teamColor: 'text-rose-500 bg-rose-50 border-rose-200',
    desc: 'ลอบสังหารชาวบ้านตอนกลางคืน และเนียนไม่ให้ถูกจับได้ตอนกลางวัน',
    ability: 'เลือกเหยื่อ 1 คนเพื่อสังหารร่วมกับหมาป่าตัวอื่นในทุกๆ คืน',
    bg: 'from-rose-900 via-slate-900 to-black',
  },
  seer: {
    name: 'ผู้หยั่งรู้ (Seer)',
    icon: '🔮',
    team: 'ฝ่ายชาวบ้าน',
    teamColor: 'text-purple-600 bg-purple-50 border-purple-200',
    desc: 'มีความสามารถหยั่งรู้ความจริงและมองทะลุบทบาทของผู้อื่น',
    ability: 'เลือกดูบทบาทที่แท้จริงของผู้เล่นอื่นได้ 1 คนในแต่ละคืน',
    bg: 'from-purple-900 via-slate-900 to-black',
  },
  bodyguard: {
    name: 'บอดี้การ์ด (Bodyguard)',
    icon: '🛡️',
    team: 'ฝ่ายชาวบ้าน',
    teamColor: 'text-blue-600 bg-blue-50 border-blue-200',
    desc: 'ผู้พิทักษ์ความปลอดภัยของหมู่บ้าน (ไม่สามารถปกป้องตัวเองได้)',
    ability: 'เลือกปกป้องผู้เล่นอื่น 1 คนในแต่ละคืน หากหมาป่าโจมตีคนนี้จะรอดชีวิต',
    bg: 'from-blue-900 via-slate-900 to-black',
  },
  witch: {
    name: 'แม่มด (Witch)',
    icon: '🧙‍♀️',
    team: 'ฝ่ายชาวบ้าน',
    teamColor: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    desc: 'ผู้ปรุงยาวิเศษ มียาชุบชีวิตและยาพิษ',
    ability: 'มียาชุบชีวิต 1 ครั้ง (ช่วยเหยื่อของหมาป่า) และยาพิษ 1 ครั้ง (เลือกสังหาร 1 คน)',
    bg: 'from-emerald-900 via-slate-900 to-black',
  },
  hunter: {
    name: 'นายพราน (Hunter)',
    icon: '🏹',
    team: 'ฝ่ายชาวบ้าน',
    teamColor: 'text-amber-600 bg-amber-50 border-amber-200',
    desc: 'นักล่าผู้มีความแม่นยำและไม่ยอมตายเดี่ยวๆ',
    ability: 'หากคุณถูกสังหาร คุณสามารถยิงผู้เล่นอื่นตายตามไปด้วยได้ 1 คน',
    bg: 'from-amber-900 via-slate-900 to-black',
  },
  villager: {
    name: 'ชาวบ้าน (Villager)',
    icon: '🧑‍🌾',
    team: 'ฝ่ายชาวบ้าน',
    teamColor: 'text-slate-700 bg-slate-100 border-slate-200',
    desc: 'ประชาชนผู้บริสุทธิ์ของหมู่บ้าน',
    ability: 'ใช้การสังเกต จับพิรุธ พูดคุย และโหวตประหารหมาป่าตอนกลางวัน',
    bg: 'from-slate-800 via-slate-900 to-black',
  },
};

export function Werewolf() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);

  const [roleRevealed, setRoleRevealed] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Synchronized Public & Private State
  const [publicState, setPublicState] = useState<WerewolfPublicState>(() =>
    normalizePublicState(null)
  );

  const [privateState, setPrivateState] = useState<WerewolfPrivateState | null>(null);
  const hostAssignedRolesRef = useRef<Record<string, WerewolfRole>>({});
  const lastPublicRevRef = useRef<number>(0);
  const hostInitRef = useRef<boolean>(false);
  const resolvingNightRef = useRef<boolean>(false);

  const playersMap = room?.players || {};
  const playerIds = Object.keys(playersMap);

  // ─── 1. Forensic Audit Logging ──────────────────────────────────────
  useEffect(() => {
    const activeRole =
      publicState.nightStep === 'wolf_action'
        ? 'werewolf'
        : publicState.nightStep === 'seer_action'
        ? 'seer'
        : publicState.nightStep === 'bodyguard_action'
        ? 'bodyguard'
        : 'none';

    console.log(`[WW_SCRIPTED_NIGHT]
night=${publicState.dayCount}
step=${publicState.nightStep}
activeRole=${activeRole}
activePlayerId=${playerId}`);

    console.log(`[WW_ROOM_PLAYERS]
roomId=${room?.roomId || 'none'}
isHost=${isHost}
currentPlayerId=${playerId}
playersCount=${playerIds.length}
playerIds=[${playerIds.join(',')}]`);
  }, [room?.roomId, playerId, isHost, playerIds.length, publicState.dayCount, publicState.nightStep]);

  // ─── 2. Subscribe to Public Game State ──────────────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const publicPath = `rooms/${room.roomId}/gameSpecificState/werewolf/public`;
    const pubRef = fb.ref(fb.db, publicPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val: WerewolfPublicState = normalizePublicState(snapshot.val());
        if (val && val.revision >= lastPublicRevRef.current) {
          const prevPhase = publicState.phase;
          lastPublicRevRef.current = val.revision;
          setPublicState(val);

          if (prevPhase !== val.phase) {
            console.log(`[WW_TRANSITION]
from=${prevPhase}
to=${val.phase}
revision=${val.revision}`);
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
  }, [room?.roomId, publicState.phase]);

  // ─── 3. Subscribe to OWN Private State ONLY ─────────────────────────
  useEffect(() => {
    if (!room?.roomId || !playerId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const privatePath = `rooms/${room.roomId}/gameSpecificState/werewolf/private/${playerId}`;
    const privRef = fb.ref(fb.db, privatePath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val: WerewolfPrivateState | null = normalizePrivateState(snapshot.val());
        if (val) {
          setPrivateState(val);
        }
      }
    };

    fb.onValue(privRef, listener);
    return () => {
      try {
        fb.off(privRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, playerId]);

  // ─── 4. Dynamic Role Assignment (Host Authoritative) ────────────────
  const distributeRoles = useCallback(async () => {
    if (!room?.roomId || !isHost || playerIds.length < 3) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    console.log(`[WW_ROLE_ASSIGN_START]
playerCount=${playerIds.length}
playerIds=[${playerIds.join(',')}]`);

    const pCount = playerIds.length;
    const roleDeck = buildRoleComposition(pCount);

    const counts = {
      werewolf: roleDeck.filter((r) => r === 'werewolf').length,
      seer: roleDeck.filter((r) => r === 'seer').length,
      bodyguard: roleDeck.filter((r) => r === 'bodyguard').length,
      villager: roleDeck.filter((r) => r === 'villager').length,
    };

    console.log(`[WW_ROLE_COMPOSITION]
playerCount=${pCount}
werewolfCount=${counts.werewolf}
seerCount=${counts.seer}
bodyguardCount=${counts.bodyguard}
villagerCount=${counts.villager}`);

    // Shuffle deck
    const shuffledRoles = [...roleDeck];
    for (let i = shuffledRoles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = shuffledRoles[i];
      shuffledRoles[i] = shuffledRoles[j];
      shuffledRoles[j] = temp;
    }

    const assignedRoles: Record<string, WerewolfRole> = {};
    const aliveMap: Record<string, boolean> = {};

    playerIds.forEach((pId, idx) => {
      const assigned = shuffledRoles[idx] || 'villager';
      assignedRoles[pId] = assigned;
      aliveMap[pId] = true;

      console.log(`[WW_ROLE_ASSIGN]
playerId=${pId}
role=${assigned}`);
    });

    hostAssignedRolesRef.current = assignedRoles;
    const livingWolves = Object.keys(assignedRoles).filter((id) => assignedRoles[id] === 'werewolf');

    console.log(`[WW_ROLE_ASSIGN_RESULT]
assignmentsCount=${Object.keys(assignedRoles).length}
assignedPlayerIds=[${Object.keys(assignedRoles).join(',')}]`);

    // Write EACH player's private state to their own private node ONLY
    for (const pId of playerIds) {
      const pRole = assignedRoles[pId];
      const privData: WerewolfPrivateState = {
        playerId: pId,
        role: pRole,
        fellowWerewolves: pRole === 'werewolf' ? livingWolves.filter((id) => id !== pId) : [],
        seerResults: {},
        nightAction: {},
        hasSubmittedNightAction: false,
        updatedAt: Date.now(),
      };
      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/werewolf/private/${pId}`),
        cleanFirebasePayload(privData)
      );
    }

    // Write Public Game State (ZERO secret roles!)
    const pubData: WerewolfPublicState = {
      phase: 'role_reveal',
      nightStep: 'wolf_action',
      dayCount: 1,
      phaseStartedAt: Date.now(),
      phaseDuration: 15,
      alivePlayers: aliveMap,
      nightDeaths: [],
      dayExecuted: null,
      winner: null,
      publicVotes: {},
      revision: (lastPublicRevRef.current || 0) + 1,
      updatedAt: Date.now(),
    };

    await fb.set(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/werewolf/public`),
      cleanFirebasePayload(pubData)
    );

    // Clean any secret data from room.currentQuestion
    nextRound(
      normalizeQuestion({
        id: `werewolf-init-${Date.now()}`,
        text: 'WEREWOLF:GAME_ACTIVE',
      })
    );
  }, [room?.roomId, isHost, playerIds, nextRound]);

  // Host initializes round 1
  useEffect(() => {
    if (room && isHost && playerIds.length >= 3 && !hostInitRef.current) {
      hostInitRef.current = true;
      distributeRoles();
    }
  }, [room?.roomId, isHost, playerIds.length, distributeRoles]);

  // ─── 5. Win Condition Check Helper ──────────────────────────────────
  const checkWinCondition = (aliveMap: Record<string, boolean>): 'villagers' | 'werewolves' | null => {
    const living = playerIds.filter((id) => (aliveMap || {})[id] !== false);
    const livingWolves = living.filter((id) => (hostAssignedRolesRef.current || {})[id] === 'werewolf');
    const livingGood = living.filter((id) => (hostAssignedRolesRef.current || {})[id] !== 'werewolf');

    console.log(`[WW_WIN_CHECK]
livingCount=${living.length}
livingWolves=${livingWolves.length}
livingGood=${livingGood.length}`);

    if (livingWolves.length === 0) return 'villagers';
    if (livingWolves.length >= livingGood.length) return 'werewolves';
    return null;
  };

  // ─── 6. Public Phase Updates (Host Authoritative) ───────────────────
  const updatePublicPhase = async (partialState: Partial<WerewolfPublicState>) => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const nextRev = (lastPublicRevRef.current || 0) + 1;
    const transitionId = `trans_${Date.now()}_${nextRev}`;
    const updated: WerewolfPublicState = {
      ...publicState,
      ...partialState,
      revision: nextRev,
      phaseTransitionId: transitionId,
      updatedAt: Date.now(),
    };

    console.log(`[WEREWOLF_PHASE]
phase=${updated.phase}
nightStep=${updated.nightStep}
dayCount=${updated.dayCount}
revision=${nextRev}`);

    await fb.set(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/werewolf/public`),
      cleanFirebasePayload(updated)
    );
  };

  // Phase 1: Role Reveal -> Night 1 (or Day Announcement -> Next Night)
  const handleStartNight = async () => {
    sound.playReveal();
    setErrorMessage(null);

    // Reset night submission locks in private states
    const fb = getSharedFirebase();
    if (fb && room?.roomId) {
      for (const pId of playerIds) {
        await fb.update(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/werewolf/private/${pId}`), {
          hasSubmittedNightAction: false,
          'nightAction/wolfVote': null,
          'nightAction/guardTarget': null,
        });
      }
    }

    await updatePublicPhase({
      phase: 'night',
      nightStep: 'wolf_action',
      phaseStartedAt: Date.now(),
      phaseDuration: 30,
      nightDeaths: [],
      publicVotes: {},
    });
  };

  // ─── 7. Scripted Step 1: Werewolf Action ─────────────────────────────
  const handleWolfKill = async (targetId: string) => {
    if (!room?.roomId || !playerId || !privateState) return;
    if (privateState.hasSubmittedNightAction) return;

    sound.playClick();
    const fb = getSharedFirebase();
    if (!fb) return;

    console.log(`[WW_WOLF_ACTION]
wolfId=${playerId}
targetId=${targetId}
round=${publicState.dayCount}
phase=night`);

    const updatedPriv: WerewolfPrivateState = {
      ...privateState,
      hasSubmittedNightAction: true,
      nightAction: {
        ...privateState.nightAction,
        wolfVote: targetId,
        submittedAt: Date.now(),
      },
      updatedAt: Date.now(),
    };
    setPrivateState(updatedPriv);
    await fb.set(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/werewolf/private/${playerId}`),
      cleanFirebasePayload(updatedPriv)
    );

    // Advance to Seer Action (Scripted Sequence)
    await updatePublicPhase({
      nightStep: 'seer_action',
    });
  };

  // ─── 8. Scripted Step 2: Seer Action ────────────────────────────────
  const handleSeerPeek = async (targetId: string) => {
    if (!room?.roomId || !playerId || !privateState) return;
    if (privateState.hasSubmittedNightAction) return;

    sound.playSuccess();
    const fb = getSharedFirebase();
    if (!fb) return;

    console.log(`[WW_SEER_ACTION]
seerId=${playerId}
targetId=${targetId}
round=${publicState.dayCount}`);

    const targetRole = hostAssignedRolesRef.current[targetId] || 'villager';
    const targetName = playersMap[targetId]?.name || 'ผู้เล่น';
    const isWolf = targetRole === 'werewolf';
    const resultStr = isWolf ? 'WEREWOLF' : 'NOT_WEREWOLF';

    console.log(`[WW_SEER_LOOKUP]
targetId=${targetId}
resolvedRole=${targetRole}
result=${resultStr}`);

    const newRecord: SeerInspectionRecord = {
      targetId,
      targetName,
      role: targetRole,
      isWerewolf: isWolf,
      round: publicState.dayCount,
    };

    const existingResults = privateState.seerResults || {};
    const updatedResults = {
      ...existingResults,
      [targetId]: newRecord,
    };

    const updatedPriv: WerewolfPrivateState = {
      ...privateState,
      hasSubmittedNightAction: true,
      seerResults: updatedResults,
      updatedAt: Date.now(),
    };
    setPrivateState(updatedPriv);
    await fb.set(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/werewolf/private/${playerId}`),
      cleanFirebasePayload(updatedPriv)
    );

    // Advance to Bodyguard Action (Scripted Sequence)
    await updatePublicPhase({
      nightStep: 'bodyguard_action',
    });
  };

  // ─── 9. Scripted Step 3: Bodyguard Action ────────────────────────────
  const handleBodyguardProtect = async (targetId: string) => {
    if (!room?.roomId || !playerId || !privateState) return;
    if (privateState.hasSubmittedNightAction) return;

    // Bodyguard Validation Rule: Cannot protect self!
    if (targetId === playerId) {
      sound.playError();
      setErrorMessage('บอดี้การ์ดไม่สามารถปกป้องตัวเองได้!');
      console.log(`[WW_BODYGUARD_VALIDATION]
bodyguardId=${playerId}
targetId=${targetId}
allowed=false
reason=self_protection_prohibited`);
      return;
    }

    setErrorMessage(null);
    sound.playClick();
    const fb = getSharedFirebase();
    if (!fb) return;

    console.log(`[WW_BODYGUARD_VALIDATION]
bodyguardId=${playerId}
targetId=${targetId}
allowed=true
reason=valid_target`);

    console.log(`[WW_BODYGUARD_ACTION]
bodyguardId=${playerId}
targetId=${targetId}
round=${publicState.dayCount}`);

    const updatedPriv: WerewolfPrivateState = {
      ...privateState,
      hasSubmittedNightAction: true,
      nightAction: {
        ...privateState.nightAction,
        guardTarget: targetId,
        submittedAt: Date.now(),
      },
      updatedAt: Date.now(),
    };
    setPrivateState(updatedPriv);
    await fb.set(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/werewolf/private/${playerId}`),
      cleanFirebasePayload(updatedPriv)
    );

    // Advance to Night Resolution (Scripted Sequence)
    await updatePublicPhase({
      nightStep: 'resolve',
    });
  };

  // ─── 10. Scripted Step 4: Night Resolution (Host Authoritative) ─────
  const resolveNightActions = useCallback(async () => {
    if (!room?.roomId || !isHost || resolvingNightRef.current) return;
    resolvingNightRef.current = true;
    sound.playSuccess();
    const fb = getSharedFirebase();
    if (!fb) {
      resolvingNightRef.current = false;
      return;
    }

    // Collect all private night actions
    const privSnaps = await fb.get(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/werewolf/private`));
    const allPriv: Record<string, WerewolfPrivateState> = privSnaps.exists() ? privSnaps.val() : {};

    const wolfVotes: Record<string, number> = {};
    let bodyguardTarget: string | null = null;

    Object.values(allPriv).forEach((p) => {
      if (p.role === 'werewolf' && p.nightAction?.wolfVote) {
        const v = p.nightAction.wolfVote;
        wolfVotes[v] = (wolfVotes[v] || 0) + 1;
      }
      if (p.role === 'bodyguard' && p.nightAction?.guardTarget) {
        bodyguardTarget = p.nightAction.guardTarget;
      }
    });

    let maxVotes = 0;
    let chosenVictim: string | null = null;
    Object.entries(wolfVotes).forEach(([tId, count]) => {
      if (count > maxVotes) {
        maxVotes = count;
        chosenVictim = tId;
      }
    });

    const deaths: string[] = [];
    const savedPlayers: string[] = [];

    if (chosenVictim) {
      if (chosenVictim === bodyguardTarget) {
        savedPlayers.push(chosenVictim);
      } else {
        deaths.push(chosenVictim);
      }
    }

    console.log(`[WW_NIGHT_RESOLVE]
round=${publicState.dayCount}
wolfTargets=${chosenVictim || 'none'}
bodyguardTarget=${bodyguardTarget || 'none'}
deaths=${deaths.join(',') || 'none'}`);

    console.log(`[WW_NIGHT_OUTCOME]
deaths=${deaths.join(',') || 'none'}
savedPlayers=${savedPlayers.join(',') || 'none'}`);

    const nextAlive = { ...(publicState.alivePlayers || {}) };
    deaths.forEach((dId) => {
      nextAlive[dId] = false;
      console.log(`[WEREWOLF_ELIMINATION]
playerId=${dId}
reason=night_death`);
    });

    const winner = checkWinCondition(nextAlive);

    if (winner) {
      await updatePublicPhase({
        phase: 'game_over',
        nightStep: 'resolve',
        alivePlayers: nextAlive,
        nightDeaths: deaths,
        winner,
        finalRoles: hostAssignedRolesRef.current,
      });
    } else {
      await updatePublicPhase({
        phase: 'day_announcement',
        nightStep: 'resolve',
        alivePlayers: nextAlive,
        nightDeaths: deaths,
        winner: null,
      });
    }
    resolvingNightRef.current = false;
  }, [room?.roomId, isHost, publicState, updatePublicPhase]);

  // Host auto-resolves when night reaches resolve step
  useEffect(() => {
    if (isHost && publicState.phase === 'night' && publicState.nightStep === 'resolve') {
      resolveNightActions();
    }
  }, [isHost, publicState.phase, publicState.nightStep, resolveNightActions]);

  // ─── 11. Day Discussion, Voting & Natural Game Loop ─────────────────
  const handleStartDiscussion = async () => {
    sound.playClick();
    await updatePublicPhase({
      phase: 'discussion',
      phaseStartedAt: Date.now(),
      phaseDuration: 60,
    });
  };

  const handleStartVote = async () => {
    sound.playClick();
    await updatePublicPhase({
      phase: 'day_vote',
      phaseStartedAt: Date.now(),
      phaseDuration: 30,
      publicVotes: {},
    });
  };

  const handleDayVote = async (targetId: string) => {
    if (!room?.roomId || !playerId) return;

    // Check if voter is alive
    const isAlive = (publicState.alivePlayers || {})[playerId] !== false;
    if (!isAlive) {
      console.log(`[WW_VOTE_VALIDATION]
voterId=${playerId}
alive=false
allowed=false
reason=dead_player`);
      return;
    }

    console.log(`[WW_VOTE_VALIDATION]
voterId=${playerId}
alive=true
allowed=true
reason=valid_vote`);

    sound.playClick();
    const fb = getSharedFirebase();
    if (!fb) return;

    const votePath = `rooms/${room.roomId}/gameSpecificState/werewolf/public/publicVotes/${playerId}`;
    await fb.set(fb.ref(fb.db, votePath), targetId);

    console.log(`[WEREWOLF_VOTE]
voterId=${playerId}
targetId=${targetId}`);
  };

  const handleResolveVote = async () => {
    if (!room?.roomId || !isHost) return;
    sound.playReveal();

    const voteCounts: Record<string, number> = {};
    Object.values(publicState.publicVotes || {}).forEach((targetId) => {
      voteCounts[targetId] = (voteCounts[targetId] || 0) + 1;
    });

    let highestVote = 0;
    Object.values(voteCounts).forEach((count) => {
      if (count > highestVote) highestVote = count;
    });

    const topCandidates = Object.entries(voteCounts)
      .filter(([_, count]) => count === highestVote && count > 0)
      .map(([tId]) => tId);

    const isTie = topCandidates.length > 1 || topCandidates.length === 0;
    let executedId: string | null = null;

    if (!isTie && topCandidates.length === 1) {
      executedId = topCandidates[0];
      console.log(`[WW_VOTE_RESULT]
winnerTarget=${executedId}
highestVotes=${highestVote}
tiedPlayers=none
result=ELIMINATED`);
    } else {
      console.log(`[WW_NO_ELIMINATION]
round=${publicState.dayCount}
reason=tie_or_no_votes
tiedPlayers=${topCandidates.join(',') || 'none'}
voteCounts=${JSON.stringify(voteCounts)}`);
    }

    const nextAlive = { ...(publicState.alivePlayers || {}) };
    if (executedId) {
      nextAlive[executedId] = false;
      console.log(`[WEREWOLF_ELIMINATION]
playerId=${executedId}
reason=day_execution`);
    }

    const winner = checkWinCondition(nextAlive);

    if (winner) {
      await updatePublicPhase({
        phase: 'game_over',
        alivePlayers: nextAlive,
        dayExecuted: executedId,
        winner,
        finalRoles: hostAssignedRolesRef.current,
      });
    } else {
      // Natural Werewolf Flow:
      // If no winner, proceed to Day Announcement of execution / tie, and naturally advance to next round!
      await updatePublicPhase({
        phase: 'day_announcement',
        alivePlayers: nextAlive,
        dayExecuted: executedId,
        winner: null,
        dayCount: publicState.dayCount + 1,
      });
    }
  };

  // ─── 12. Rematch Handler ────────────────────────────────────────────
  const handleRematch = async () => {
    if (!isHost) return;
    console.log(`[WEREWOLF_REMATCH]
roomId=${room?.roomId || 'none'}`);
    await distributeRoles();
  };

  if (!room || !playerId) return null;

  const myRole: WerewolfRole = privateState?.role || 'villager';
  const isMyAlive = (publicState.alivePlayers || {})[playerId] !== false;
  const livingPlayers = playerIds.filter((id) => (publicState.alivePlayers || {})[id] !== false);
  const otherWolves = privateState?.fellowWerewolves || [];
  const seerInspections = Object.values(privateState?.seerResults || {});
  const nightDeathsList = publicState.nightDeaths || [];

  return (
    <div
      className={`flex-1 flex flex-col items-center p-3 sm:p-4 max-w-xl mx-auto w-full transition-all duration-700 select-none ${
        publicState.phase === 'night'
          ? 'bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 text-white rounded-3xl min-h-[600px] shadow-2xl'
          : 'text-slate-800'
      }`}
    >
      {/* ─── Top Header ────────────────────────────────────────── */}
      <div className="w-full text-center mb-4">
        <h2 className="text-xl sm:text-2xl font-black flex items-center justify-center gap-2">
          {publicState.phase === 'night' ? (
            <Moon className="w-6 h-6 text-indigo-400 fill-indigo-400 animate-pulse" />
          ) : (
            <Sun className="w-6 h-6 text-amber-500" />
          )}
          เกมล่าหมาป่า (Werewolf) 🐺
        </h2>
        <p className="text-xs font-semibold opacity-75 mt-0.5">
          วันที่ {publicState.dayCount} • ผู้รอดชีวิต: {livingPlayers.length}/{playerIds.length} คน
        </p>
      </div>

      {/* Error Alert Box */}
      {errorMessage && (
        <div className="w-full mb-3 p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2 text-rose-700 text-xs font-bold animate-shake">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* ─── WAITING FOR MINIMUM PLAYERS (< 3) ────────────────── */}
      {playerIds.length < 3 && (
        <div className="w-full space-y-4">
          <Card className="p-6 sm:p-8 text-center bg-white border border-slate-100 shadow-xl rounded-3xl">
            <Users className="w-12 h-12 text-indigo-500 mx-auto mb-3 animate-pulse" />
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 mb-2">
              กำลังรอผู้เล่นเข้าร่วม...
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              เกม Werewolf ต้องมีผู้เล่นอย่างน้อย 3 คน (ปัจจุบันมี {playerIds.length}/3 คน)
            </p>
            <div className="mt-4 flex flex-wrap gap-2 justify-center">
              {playerIds.map((id) => (
                <span key={id} className="bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-xl font-bold text-xs border border-indigo-100">
                  👤 {playersMap[id]?.name || id}
                </span>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ─── PHASE 1: ROLE REVEAL ─────────────────────────── */}
      {publicState.phase === 'role_reveal' && playerIds.length >= 3 && (
        <div className="w-full space-y-4">
          <Card className="p-6 sm:p-8 text-center bg-white border border-slate-100 shadow-xl rounded-3xl">
            <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3.5 py-1 rounded-full uppercase mb-4 inline-block border border-indigo-100">
              การ์ดบทบาทลับของคุณ
            </span>

            {!roleRevealed ? (
              <div
                onClick={() => {
                  sound.playClick();
                  setRoleRevealed(true);
                }}
                className="my-6 p-10 rounded-3xl bg-gradient-to-br from-indigo-600 to-slate-900 text-white cursor-pointer hover:scale-102 active:scale-98 transition-all flex flex-col items-center shadow-xl select-none"
              >
                <Lock className="w-14 h-14 mb-4 animate-bounce text-indigo-300" />
                <h3 className="text-xl sm:text-2xl font-black">แตะเพื่อเปิดดูบทบาท</h3>
                <p className="text-xs text-indigo-200 mt-2">ห้ามให้เพื่อนข้างๆ แอบดูนะ!</p>
              </div>
            ) : (
              <motion.div initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} className="my-4">
                <span className="text-6xl mb-3 block">{ROLE_CONFIG[myRole].icon}</span>
                <h3 className="text-2xl font-black text-slate-900 mb-1">{ROLE_CONFIG[myRole].name}</h3>
                <span className={`text-xs font-bold px-3 py-1 rounded-full border ${ROLE_CONFIG[myRole].teamColor}`}>
                  {ROLE_CONFIG[myRole].team}
                </span>

                <div className="mt-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-left">
                  <p className="text-xs font-bold text-slate-500 uppercase mb-1">ความสามารถพิเศษ:</p>
                  <p className="text-xs sm:text-sm font-semibold text-slate-800 leading-relaxed">
                    {ROLE_CONFIG[myRole].ability}
                  </p>
                </div>

                {myRole === 'werewolf' && otherWolves.length > 0 && (
                  <div className="mt-3 p-3.5 bg-rose-50 rounded-2xl border border-rose-200 text-left">
                    <p className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                      <span>🐺</span> หมาป่าร่วมฝูงของคุณคือ:
                    </p>
                    <p className="text-sm font-black text-rose-900 mt-1">
                      {otherWolves.map((id) => playersMap[id]?.name || id).join(', ')}
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </Card>

          <div className="w-full">
            {isHost ? (
              <Button size="lg" className="w-full py-5 text-base font-black shadow-lg cursor-pointer" onClick={handleStartNight}>
                เข้าสู่คืนแรก (Night 1) 🌙
              </Button>
            ) : (
              <p className="text-center text-slate-400 text-xs sm:text-sm py-3">⏳ รอหัวหน้าห้องกดเริ่มคืนแรก...</p>
            )}
          </div>
        </div>
      )}

      {/* ─── PHASE 2: SCRIPTED NIGHT PHASE ─────────────────── */}
      {publicState.phase === 'night' && playerIds.length >= 3 && (
        <div className="w-full space-y-4">
          <div className="text-center p-4 bg-slate-900/60 border border-indigo-500/20 rounded-3xl backdrop-blur-xs">
            <span className="text-4xl mb-1 block animate-pulse">🌙</span>
            <h3 className="text-xl sm:text-2xl font-black text-indigo-200">🌙 ค่ำคืนอันเงียบสงัด...</h3>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 font-medium">ทุกคนจงหลับตาลง... เสียงลมหนาวพัดผ่าน ผู้มีพลังพิเศษกำลังตื่นขึ้นในความมืด</p>
          </div>

          <div className="p-5 bg-slate-800/90 rounded-3xl border border-slate-700 shadow-lg">
            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-700">
              <span className="text-3xl">{ROLE_CONFIG[myRole].icon}</span>
              <div>
                <span className="text-[11px] text-indigo-300 font-bold block">บทบาทของคุณ</span>
                <h4 className="font-black text-lg text-white">{ROLE_CONFIG[myRole].name}</h4>
              </div>
            </div>

            {/* STEP 1: WEREWOLF ACTION */}
            {publicState.nightStep === 'wolf_action' && (
              <div>
                {myRole === 'werewolf' && isMyAlive ? (
                  <div>
                    <p className="text-rose-300 text-xs sm:text-sm mb-3 font-bold flex items-center gap-1.5">
                      <Crosshair className="w-4 h-4" /> 🐺 มนุษย์หมาป่า จงตื่นขึ้นและเลือกเหยื่อ 1 คน:
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {livingPlayers.map((id) => (
                        <button
                          key={id}
                          onClick={() => handleWolfKill(id)}
                          disabled={Boolean(privateState?.hasSubmittedNightAction)}
                          className={`p-3 rounded-2xl border text-xs sm:text-sm font-bold transition-all cursor-pointer disabled:opacity-60 ${
                            privateState?.nightAction?.wolfVote === id
                              ? 'bg-rose-600 border-rose-400 text-white shadow-lg ring-2 ring-rose-400'
                              : 'bg-slate-700/80 border-slate-600 text-slate-200 hover:bg-slate-700'
                          }`}
                        >
                          {playersMap[id]?.name}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="py-6 text-center">
                    <span className="text-4xl mb-2 block">🐺</span>
                    <p className="text-slate-300 text-xs sm:text-sm font-medium">มนุษย์หมาป่ากำลังเลือกล่าเหยื่อในความมืด...</p>
                    <p className="text-xs text-slate-500 mt-1">หลับตาลงและอย่าส่งเสียง</p>
                  </div>
                )}
              </div>
            )}

            {/* STEP 2: SEER ACTION */}
            {publicState.nightStep === 'seer_action' && (
              <div>
                {myRole === 'seer' && isMyAlive ? (
                  <div>
                    <p className="text-purple-300 text-xs sm:text-sm mb-3 font-bold flex items-center gap-1.5">
                      <Eye className="w-4 h-4" /> 🔮 ผู้หยั่งรู้ จงตื่นขึ้นและเลือกดูบทบาทลับ 1 คน:
                    </p>
                    <div className="grid grid-cols-2 gap-2.5 mb-3">
                      {livingPlayers
                        .filter((id) => id !== playerId)
                        .map((id) => (
                          <button
                            key={id}
                            onClick={() => handleSeerPeek(id)}
                            disabled={Boolean(privateState?.hasSubmittedNightAction)}
                            className="p-3 rounded-2xl border bg-slate-700/80 border-slate-600 text-slate-200 hover:bg-slate-700 text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-60"
                          >
                            {playersMap[id]?.name}
                          </button>
                        ))}
                    </div>

                    {seerInspections.length > 0 && (
                      <div className="space-y-2 mt-3">
                        <p className="text-xs font-bold text-purple-300">ผลการหยั่งรู้ทั้งหมดของคุณ:</p>
                        {seerInspections.map((rec) => (
                          <div key={rec.targetId} className="p-3 bg-purple-900/80 rounded-2xl border border-purple-500 text-xs">
                            <span className="text-white font-bold">{rec.targetName}</span>: {rec.isWerewolf ? '🐺 มนุษย์หมาป่า!' : '🧑‍🌾 ไม่ใช่หมาป่า (ฝ่ายดี)'}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-6 text-center">
                    <span className="text-4xl mb-2 block">🔮</span>
                    <p className="text-slate-300 text-xs sm:text-sm font-medium">ผู้หยั่งรู้กำลังเพ่งกระแสจิตในความมืด...</p>
                    <p className="text-xs text-slate-500 mt-1">หลับตาลงและอย่าส่งเสียง</p>
                  </div>
                )}
              </div>
            )}

            {/* STEP 3: BODYGUARD ACTION */}
            {publicState.nightStep === 'bodyguard_action' && (
              <div>
                {myRole === 'bodyguard' && isMyAlive ? (
                  <div>
                    <p className="text-blue-300 text-xs sm:text-sm mb-3 font-bold flex items-center gap-1.5">
                      <Shield className="w-4 h-4" /> 🛡️ บอดี้การ์ด จงตื่นขึ้นและเลือกคุ้มกันผู้เล่นอื่น 1 คน:
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {livingPlayers
                        .filter((id) => id !== playerId)
                        .map((id) => (
                          <button
                            key={id}
                            onClick={() => handleBodyguardProtect(id)}
                            disabled={Boolean(privateState?.hasSubmittedNightAction)}
                            className={`p-3 rounded-2xl border text-xs sm:text-sm font-bold transition-all cursor-pointer disabled:opacity-60 ${
                              privateState?.nightAction?.guardTarget === id
                                ? 'bg-blue-600 border-blue-400 text-white shadow-lg ring-2 ring-blue-400'
                              : 'bg-slate-700/80 border-slate-600 text-slate-200 hover:bg-slate-700'
                          }`}
                        >
                          {playersMap[id]?.name}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="py-6 text-center">
                    <span className="text-4xl mb-2 block">🛡️</span>
                    <p className="text-slate-300 text-xs sm:text-sm font-medium">บอดี้การ์ดกำลังออกลาดตระเวนคุ้มกันหมู่บ้าน...</p>
                    <p className="text-xs text-slate-500 mt-1">หลับตาลงและอย่าส่งเสียง</p>
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: RESOLVE STEP */}
            {publicState.nightStep === 'resolve' && (
              <div className="py-6 text-center">
                <span className="text-4xl mb-2 block animate-spin">⏳</span>
                <p className="text-slate-300 text-xs sm:text-sm font-medium">กำลังสรุปเหตุการณ์ค่ำคืน...</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── PHASE 3: DAWN ANNOUNCEMENT ─────────────────── */}
      {publicState.phase === 'day_announcement' && playerIds.length >= 3 && (
        <div className="w-full space-y-4">
          <Card className="p-6 text-center bg-white border border-slate-100 shadow-xl rounded-3xl">
            <span className="text-5xl mb-2 block animate-bounce">☀️</span>
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mb-1">☀️ รุ่งเช้ามาถึงแล้ว...</h3>
            <p className="text-slate-500 text-xs sm:text-sm font-medium mb-3">แสงอรุณสาดส่องทั่วหมู่บ้าน... ความจริงในรัตติกาลกำลังจะถูกเปิดเผย</p>

            {nightDeathsList.length > 0 ? (
              <div className="my-4 p-4 bg-rose-50 rounded-2xl border border-rose-200">
                <Skull className="w-8 h-8 text-rose-500 mx-auto mb-1" />
                <h4 className="text-base font-bold text-rose-900">
                  {nightDeathsList.map((id) => playersMap[id]?.name || id).join(', ')} เสียชีวิตในคืนที่ผ่านมา! 💀
                </h4>
              </div>
            ) : publicState.dayExecuted ? (
              <div className="my-4 p-4 bg-amber-50 rounded-2xl border border-amber-200">
                <Vote className="w-8 h-8 text-amber-600 mx-auto mb-1" />
                <h4 className="text-base font-bold text-amber-900">
                  {playersMap[publicState.dayExecuted]?.name || publicState.dayExecuted} ถูกโหวตประหารในวันนี้! ⚖️
                </h4>
              </div>
            ) : (
              <div className="my-4 p-4 bg-emerald-50 rounded-2xl border border-emerald-200">
                <Shield className="w-8 h-8 text-emerald-500 mx-auto mb-1" />
                <h4 className="text-base font-bold text-emerald-900">เมื่อคืนนี้ไม่มีใครตาย! ทุกคนปลอดภัยดี 🎉</h4>
              </div>
            )}
          </Card>

          {isHost ? (
            <div className="space-y-2">
              <Button size="lg" className="w-full py-5 text-base font-black shadow-xl cursor-pointer" onClick={handleStartDiscussion}>
                เปิดการอภิปราย (Discussion) 💬
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="w-full py-4 text-sm font-bold border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 cursor-pointer"
                onClick={handleStartNight}
              >
                เข้าสู่ค่ำคืนถัดไป (Night {publicState.dayCount}) 🌙
              </Button>
            </div>
          ) : (
            <p className="text-center text-slate-400 text-xs sm:text-sm py-3">⏳ รอหัวหน้าห้องเปิดการอภิปรายหรือเริ่มคืนถัดไป...</p>
          )}
        </div>
      )}

      {/* ─── PHASE 3.5: DISCUSSION PHASE ────────────────── */}
      {publicState.phase === 'discussion' && playerIds.length >= 3 && (
        <div className="w-full space-y-4">
          <Card className="p-6 text-center bg-white border border-slate-100 shadow-xl rounded-3xl">
            <MessageSquare className="w-10 h-10 text-indigo-500 mx-auto mb-2 animate-pulse" />
            <h3 className="text-xl font-black text-slate-900 mb-1">ช่วงเวลาอภิปราย 💬</h3>
            <p className="text-slate-500 text-xs mb-4">พูดคุย ซักถาม จับพิรุธ เพื่อหาตัวมนุษย์หมาป่า</p>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-left space-y-1 text-xs">
              <span className="font-bold text-slate-700">ผู้เล่นที่ยังมีชีวิต ({livingPlayers.length} คน):</span>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {livingPlayers.map((id) => (
                  <span key={id} className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg font-bold">
                    {playersMap[id]?.name}
                  </span>
                ))}
              </div>
            </div>
          </Card>

          {isHost ? (
            <Button
              size="lg"
              className="w-full py-5 text-base font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl cursor-pointer"
              onClick={handleStartVote}
            >
              เปิดการโหวตประหาร (Vote) 🗳️
            </Button>
          ) : (
            <p className="text-center text-slate-400 text-xs sm:text-sm py-3">⏳ รอหัวหน้าห้องเปิดการโหวต...</p>
          )}
        </div>
      )}

      {/* ─── PHASE 4: DAY VOTE ───────────────────────────── */}
      {publicState.phase === 'day_vote' && playerIds.length >= 3 && (
        <div className="w-full space-y-4">
          <Card className="p-5 text-center bg-white border border-slate-100 shadow-xl rounded-3xl">
            <h3 className="text-xl font-black text-slate-900 mb-1">การโหวตประหาร 🗳️</h3>
            <p className="text-slate-500 text-xs mb-4">แตะเลือกผู้ต้องสงสัยที่คุณต้องการโหวตประหาร</p>

            <div className="grid grid-cols-2 gap-2.5">
              {livingPlayers.map((id) => {
                const isSelected = publicState.publicVotes?.[playerId] === id;
                const voteCount = Object.values(publicState.publicVotes || {}).filter((tId) => tId === id).length;

                return (
                  <button
                    key={id}
                    onClick={() => handleDayVote(id)}
                    disabled={!isMyAlive}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center transition-all cursor-pointer disabled:opacity-50 ${
                      isSelected
                        ? 'bg-rose-50 border-rose-500 ring-2 ring-rose-500/20'
                        : 'bg-white border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <Avatar name={playersMap[id]?.name || 'Player'} size="md" className="mb-1.5" />
                    <span className="font-bold text-slate-800 text-xs truncate max-w-full">{playersMap[id]?.name}</span>
                    <span className="text-[11px] font-black text-rose-600 bg-rose-100 px-2 py-0.5 rounded-full mt-1.5">
                      {voteCount} โหวต 🗳️
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          {isHost ? (
            <Button
              size="lg"
              className="w-full py-5 text-base font-black bg-rose-600 hover:bg-rose-700 text-white shadow-xl cursor-pointer"
              onClick={handleResolveVote}
            >
              สรุปผลและตัดสินการโหวตประหาร ⚖️
            </Button>
          ) : (
            <p className="text-center text-slate-400 text-xs sm:text-sm py-3">⏳ รอหัวหน้าห้องสรุปผลโหวต...</p>
          )}
        </div>
      )}

      {/* ─── PHASE 5: GAME OVER ──────────────────────────── */}
      {publicState.phase === 'game_over' && (
        <div className="w-full space-y-4">
          <Card className="p-6 text-center bg-white border border-slate-100 shadow-2xl rounded-3xl">
            <Award className="w-14 h-14 text-amber-500 mx-auto mb-2 animate-bounce" />
            <h3 className="text-2xl font-black text-slate-900 my-1">
              {publicState.winner === 'villagers' ? '🎉 ฝ่ายชาวบ้านชนะ!' : '🐺 ฝ่ายมนุษย์หมาป่าชนะ!'}
            </h3>
            <p className="text-slate-500 text-xs mb-4">
              {publicState.winner === 'villagers'
                ? 'ชาวบ้านสามารถกำจัดมนุษย์หมาป่าได้หมดสิ้น หมู่บ้านกลับสู่ความสงบสุข'
                : 'หมาป่าสามารถยึดครองหมู่บ้านได้สำเร็จ! 🐺'}
            </p>

            <h4 className="font-bold text-slate-700 text-left text-xs mb-2">เปิดเผยบทบาทจริงของทุกคน:</h4>
            <div className="space-y-1.5">
              {playerIds.map((id) => {
                const fRole = publicState.finalRoles?.[id] || hostAssignedRolesRef.current[id] || 'villager';
                return (
                  <div key={id} className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-2">
                      <Avatar name={playersMap[id]?.name || 'Player'} size="sm" />
                      <span className="font-bold text-slate-800 text-xs">{playersMap[id]?.name}</span>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${ROLE_CONFIG[fRole].teamColor}`}>
                      {ROLE_CONFIG[fRole].name}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>

          <div className="space-y-2">
            {isHost ? (
              <>
                <Button size="lg" className="w-full py-5 text-base font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg cursor-pointer" onClick={handleRematch}>
                  <RotateCcw className="w-5 h-5 mr-2" /> เริ่มเล่นใหม่อีกรอบ 🎮
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full py-3.5 text-xs font-bold border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                  onClick={() => finishGame()}
                >
                  <Award className="w-4 h-4 mr-1.5 text-amber-500" /> ดูสรุปผลการแข่งขัน 🏆
                </Button>
              </>
            ) : (
              <p className="text-xs sm:text-sm text-slate-400 text-center font-medium py-2">
                ⏳ รอหัวหน้าห้องเริ่มเกมใหม่หรือดูสรุปผล...
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
