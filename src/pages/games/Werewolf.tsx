import React, { useState, useEffect } from 'react';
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
  CheckCircle2
} from 'lucide-react';

import { normalizeQuestion } from '../../games/utils/gameFlowUtils';

export type WerewolfRole = 'werewolf' | 'seer' | 'bodyguard' | 'witch' | 'hunter' | 'villager';

export interface WerewolfGameState {
  phase: 'role_reveal' | 'night' | 'day_announcement' | 'day_vote' | 'hunter_revenge' | 'game_over';
  roles: Record<string, WerewolfRole>;
  alive: Record<string, boolean>;
  nightVictim: string | null;
  nightProtected: string | null;
  nightHealed: boolean;
  nightPoisoned: string | null;
  witchHealUsed: boolean;
  witchPoisonUsed: boolean;
  dayVotes: Record<string, string>; // voterId -> targetId
  nightDeaths: string[];
  dayExecuted: string | null;
  hunterTriggeredBy: string | null;
  winner: 'villagers' | 'werewolves' | null;
  dayCount: number;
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
    bg: 'from-rose-900 via-slate-900 to-black'
  },
  seer: {
    name: 'ผู้หยั่งรู้ (Seer)',
    icon: '🔮',
    team: 'ฝ่ายชาวบ้าน',
    teamColor: 'text-purple-600 bg-purple-50 border-purple-200',
    desc: 'มีความสามารถหยั่งรู้ความจริงและมองทะลุบทบาทของผู้อื่น',
    ability: 'เลือกดูบทบาทที่แท้จริงของผู้เล่นอื่นได้ 1 คนในแต่ละคืน',
    bg: 'from-purple-900 via-slate-900 to-black'
  },
  bodyguard: {
    name: 'บอดี้การ์ด (Bodyguard)',
    icon: '🛡️',
    team: 'ฝ่ายชาวบ้าน',
    teamColor: 'text-blue-600 bg-blue-50 border-blue-200',
    desc: 'ผู้พิทักษ์ความปลอดภัยของหมู่บ้าน',
    ability: 'เลือกปกป้องผู้เล่น 1 คนในแต่ละคืน หากหมาป่าโจมตีคนนี้จะรอดชีวิต',
    bg: 'from-blue-900 via-slate-900 to-black'
  },
  witch: {
    name: 'แม่มด (Witch)',
    icon: '🧙‍♀️',
    team: 'ฝ่ายชาวบ้าน',
    teamColor: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    desc: 'ผู้ปรุงยาวิเศษ มียาชุบชีวิตและยาพิษ',
    ability: 'มียาชุบชีวิต 1 ครั้ง (ช่วยเหยื่อของหมาป่า) และยาพิษ 1 ครั้ง (เลือกสังหาร 1 คน)',
    bg: 'from-emerald-900 via-slate-900 to-black'
  },
  hunter: {
    name: 'นายพราน (Hunter)',
    icon: '🏹',
    team: 'ฝ่ายชาวบ้าน',
    teamColor: 'text-amber-600 bg-amber-50 border-amber-200',
    desc: 'นักล่าผู้มีความแม่นยำและไม่ยอมตายเดี่ยวๆ',
    ability: 'หากคุณถูกหมาป่าสังหารหรือถูกโหวตประหาร คุณสามารถยิงผู้เล่นอื่นตายตามไปด้วยได้ 1 คน',
    bg: 'from-amber-900 via-slate-900 to-black'
  },
  villager: {
    name: 'ชาวบ้าน (Villager)',
    icon: '🧑‍🌾',
    team: 'ฝ่ายชาวบ้าน',
    teamColor: 'text-slate-700 bg-slate-100 border-slate-200',
    desc: 'ประชาชนผู้บริสุทธิ์ของหมู่บ้าน',
    ability: 'ใช้การสังเกต จับพิรุธ พูดคุย และโหวตประหารหมาป่าตอนกลางวัน',
    bg: 'from-slate-800 via-slate-900 to-black'
  }
};

export function Werewolf() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);

  const [roleRevealed, setRoleRevealed] = useState(false);
  const [seerInsight, setSeerInsight] = useState<{ name: string; role: WerewolfRole } | null>(null);

  // Extract global state from room.currentQuestion.text
  const questionText = room?.currentQuestion?.text || '';
  const isWerewolfState = questionText.startsWith('WEREWOLF:');

  let gameState: WerewolfGameState = {
    phase: 'role_reveal',
    roles: {},
    alive: {},
    nightVictim: null,
    nightProtected: null,
    nightHealed: false,
    nightPoisoned: null,
    witchHealUsed: false,
    witchPoisonUsed: false,
    dayVotes: {},
    nightDeaths: [],
    dayExecuted: null,
    hunterTriggeredBy: null,
    winner: null,
    dayCount: 1
  };

  if (isWerewolfState) {
    try {
      gameState = JSON.parse(questionText.replace('WEREWOLF:', ''));
    } catch {}
  }

  const playersMap = room?.players || {};
  const playerIds = Object.keys(playersMap);

  // Ensure role distribution includes ALL current player IDs
  useEffect(() => {
    if (room && isHost) {
      const assignedCount = Object.keys(gameState.roles || {}).length;
      if (!isWerewolfState || assignedCount === 0 || (playerIds.length > 0 && assignedCount !== playerIds.length)) {
        distributeRoles();
      }
    }
  }, [room?.roomId, isHost, playerIds.length, isWerewolfState]);

  const distributeRoles = () => {
    const pCount = playerIds.length;
    if (pCount === 0) return;

    // Shuffle player IDs
    const shuffled = [...playerIds];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = temp;
    }

    const assignedRoles: Record<string, WerewolfRole> = {};
    const aliveMap: Record<string, boolean> = {};

    // 1st slot is ALWAYS Werewolf 🐺 (Guarantees at least 1 werewolf even in 2 or 3 player rooms!)
    assignedRoles[shuffled[0]] = 'werewolf';

    if (pCount >= 6) {
      assignedRoles[shuffled[1]] = 'werewolf';
    }

    let nextIdx = pCount >= 6 ? 2 : 1;

    // 2nd slot is Seer 🔮
    if (shuffled[nextIdx]) {
      assignedRoles[shuffled[nextIdx]] = 'seer';
      nextIdx++;
    }

    // 3rd slot is Bodyguard 🛡️ (if 4+ players)
    if (pCount >= 4 && shuffled[nextIdx]) {
      assignedRoles[shuffled[nextIdx]] = 'bodyguard';
      nextIdx++;
    }

    // 4th slot is Witch 🧙‍♀️ (if 5+ players)
    if (pCount >= 5 && shuffled[nextIdx]) {
      assignedRoles[shuffled[nextIdx]] = 'witch';
      nextIdx++;
    }

    // 5th slot is Hunter 🏹 (if 7+ players)
    if (pCount >= 7 && shuffled[nextIdx]) {
      assignedRoles[shuffled[nextIdx]] = 'hunter';
      nextIdx++;
    }

    // Remaining slots are Villagers 🧑‍🌾
    shuffled.forEach((pId) => {
      if (!assignedRoles[pId]) {
        assignedRoles[pId] = 'villager';
      }
      aliveMap[pId] = true;
    });

    const newState: WerewolfGameState = {
      phase: 'role_reveal',
      roles: assignedRoles,
      alive: aliveMap,
      nightVictim: null,
      nightProtected: null,
      nightHealed: false,
      nightPoisoned: null,
      witchHealUsed: false,
      witchPoisonUsed: false,
      dayVotes: {},
      nightDeaths: [],
      dayExecuted: null,
      hunterTriggeredBy: null,
      winner: null,
      dayCount: 1
    };

    updateState(newState);
  };

  const updateState = (newState: WerewolfGameState) => {
    nextRound(normalizeQuestion({
      id: `werewolf-state-${Date.now()}`,
      text: `WEREWOLF:${JSON.stringify(newState)}`
    }));
  };

  if (!room || !playerId) return null;

  const myRole: WerewolfRole = gameState.roles[playerId] || 'villager';
  const isMyAlive = gameState.alive[playerId] !== false;
  const livingPlayers = playerIds.filter((id) => gameState.alive[id] !== false);
  const otherWolves = playerIds.filter((id) => gameState.roles[id] === 'werewolf' && id !== playerId);

  // Check Win Condition
  const checkWinCondition = (aliveMap: Record<string, boolean>): 'villagers' | 'werewolves' | null => {
    const living = playerIds.filter((id) => aliveMap[id] !== false);
    const livingWolves = living.filter((id) => gameState.roles[id] === 'werewolf');
    const livingVillagers = living.filter((id) => gameState.roles[id] !== 'werewolf');

    if (livingWolves.length === 0) return 'villagers';
    if (livingWolves.length >= livingVillagers.length) return 'werewolves';
    return null;
  };

  // Phase 1 -> Night 1
  const handleStartNight = () => {
    sound.playReveal();
    setSeerInsight(null);
    updateState({
      ...gameState,
      phase: 'night',
      nightVictim: null,
      nightProtected: null,
      nightHealed: false,
      nightPoisoned: null,
      dayVotes: {}
    });
  };

  // Werewolf Kill Action
  const handleWolfKill = (targetId: string) => {
    sound.playClick();
    updateState({ ...gameState, nightVictim: targetId });
  };

  // Seer Peek Action
  const handleSeerPeek = (targetId: string) => {
    sound.playSuccess();
    const targetRole = gameState.roles[targetId] || 'villager';
    const targetName = playersMap[targetId]?.name || 'ผู้เล่น';
    setSeerInsight({ name: targetName, role: targetRole });
  };

  // Bodyguard Protect Action
  const handleBodyguardProtect = (targetId: string) => {
    sound.playClick();
    updateState({ ...gameState, nightProtected: targetId });
  };

  // Witch Heal Action
  const handleWitchHeal = () => {
    sound.playSuccess();
    updateState({ ...gameState, nightHealed: true, witchHealUsed: true });
  };

  // Witch Poison Action
  const handleWitchPoison = (targetId: string) => {
    sound.playClick();
    updateState({ ...gameState, nightPoisoned: targetId, witchPoisonUsed: true });
  };

  // Resolve Night Phase -> Dawn
  const handleResolveNight = () => {
    sound.playSuccess();
    const deaths: string[] = [];

    // Check werewolf victim
    const victim = gameState.nightVictim;
    const isProtected = victim && victim === gameState.nightProtected;
    const isHealed = gameState.nightHealed;

    if (victim && !isProtected && !isHealed) {
      deaths.push(victim);
    }

    // Check witch poison
    if (gameState.nightPoisoned && !deaths.includes(gameState.nightPoisoned)) {
      deaths.push(gameState.nightPoisoned);
    }

    const nextAlive = { ...gameState.alive };
    deaths.forEach((id) => {
      nextAlive[id] = false;
    });

    // Check if Hunter was killed
    const hunterDied = deaths.find((id) => gameState.roles[id] === 'hunter');
    const winner = checkWinCondition(nextAlive);

    if (hunterDied && !winner) {
      updateState({
        ...gameState,
        phase: 'hunter_revenge',
        alive: nextAlive,
        nightDeaths: deaths,
        hunterTriggeredBy: hunterDied,
        winner: null
      });
    } else {
      updateState({
        ...gameState,
        phase: winner ? 'game_over' : 'day_announcement',
        alive: nextAlive,
        nightDeaths: deaths,
        winner: winner || null
      });
    }
  };

  // Dawn -> Vote Phase
  const handleStartVote = () => {
    sound.playClick();
    updateState({
      ...gameState,
      phase: 'day_vote',
      dayVotes: {}
    });
  };

  // Player casts day vote
  const handleDayVote = (targetId: string) => {
    if (!isMyAlive) return;
    sound.playClick();
    const votes = { ...gameState.dayVotes, [playerId]: targetId };
    updateState({
      ...gameState,
      dayVotes: votes
    });
  };

  // Resolve Day Vote -> Execution
  const handleResolveVote = () => {
    sound.playReveal();

    const voteCounts: Record<string, number> = {};
    Object.values(gameState.dayVotes).forEach((targetId) => {
      voteCounts[targetId] = (voteCounts[targetId] || 0) + 1;
    });

    let highestVote = 0;
    let executedId: string | null = null;

    Object.entries(voteCounts).forEach(([tId, count]) => {
      if (count > highestVote) {
        highestVote = count;
        executedId = tId;
      }
    });

    const nextAlive = { ...gameState.alive };
    if (executedId) {
      nextAlive[executedId] = false;
    }

    const hunterDied = executedId && gameState.roles[executedId] === 'hunter';
    const winner = checkWinCondition(nextAlive);

    if (hunterDied && !winner) {
      updateState({
        ...gameState,
        phase: 'hunter_revenge',
        alive: nextAlive,
        dayExecuted: executedId,
        nightDeaths: [],
        hunterTriggeredBy: executedId,
        winner: null
      });
    } else {
      updateState({
        ...gameState,
        phase: winner ? 'game_over' : 'day_announcement',
        alive: nextAlive,
        dayExecuted: executedId,
        nightDeaths: [],
        winner: winner || null,
        dayCount: gameState.dayCount + 1
      });
    }
  };

  // Hunter Revenge Shot
  const handleHunterShoot = (targetId: string) => {
    sound.playReveal();
    const nextAlive = { ...gameState.alive, [targetId]: false };
    const winner = checkWinCondition(nextAlive);

    updateState({
      ...gameState,
      phase: winner ? 'game_over' : 'day_announcement',
      alive: nextAlive,
      nightDeaths: [...gameState.nightDeaths, targetId],
      hunterTriggeredBy: null,
      winner: winner || null
    });
  };

  const isHunterShooting = gameState.phase === 'hunter_revenge' && gameState.hunterTriggeredBy === playerId;

  return (
    <div
      className={`flex-1 flex flex-col items-center p-4 max-w-xl mx-auto w-full transition-all duration-700 ${
        gameState.phase === 'night'
          ? 'bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 text-white rounded-3xl min-h-[600px] shadow-2xl'
          : 'text-slate-800'
      }`}
    >
      {/* Top Header */}
      <div className="w-full text-center mb-6">
        <h2 className="text-2xl font-black flex items-center justify-center gap-2">
          {gameState.phase === 'night' ? (
            <Moon className="w-7 h-7 text-indigo-400 fill-indigo-400 animate-pulse" />
          ) : (
            <Sun className="w-7 h-7 text-amber-500" />
          )}
          เกมล่าหมาป่า (Werewolf) 🐺
        </h2>
        <p className="text-xs font-semibold opacity-75 mt-0.5">
          วันที่ {gameState.dayCount} • ผู้รอดชีวิต: {livingPlayers.length}/{playerIds.length} คน
        </p>
      </div>

      {/* ─── PHASE 1: ROLE REVEAL ─────────────────────────── */}
      {gameState.phase === 'role_reveal' && (
        <div className="w-full space-y-6">
          <Card className="p-8 text-center bg-white border border-slate-100 shadow-xl rounded-3xl">
            <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase mb-4 inline-block">
              การ์ดบทบาทลับของคุณ
            </span>

            {!roleRevealed ? (
              <div
                onClick={() => {
                  sound.playClick();
                  setRoleRevealed(true);
                }}
                className="my-8 p-12 rounded-3xl bg-gradient-to-br from-indigo-600 to-slate-900 text-white cursor-pointer hover:scale-102 active:scale-98 transition-all flex flex-col items-center shadow-xl select-none"
              >
                <Lock className="w-16 h-16 mb-4 animate-bounce text-indigo-300" />
                <h3 className="text-2xl font-black">แตะเพื่อเปิดดูบทบาท</h3>
                <p className="text-xs text-indigo-200 mt-2">ห้ามให้เพื่อนข้างๆ แอบดูนะ!</p>
              </div>
            ) : (
              <motion.div initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} className="my-6">
                <span className="text-7xl mb-4 block">{ROLE_CONFIG[myRole].icon}</span>
                <h3 className="text-3xl font-black text-slate-900 mb-1">{ROLE_CONFIG[myRole].name}</h3>
                <span className={`text-xs font-bold px-3 py-1 rounded-full border ${ROLE_CONFIG[myRole].teamColor}`}>
                  {ROLE_CONFIG[myRole].team}
                </span>

                <div className="mt-6 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-left">
                  <p className="text-xs font-bold text-slate-500 uppercase mb-1">ความสามารถพิเศษ:</p>
                  <p className="text-sm font-semibold text-slate-800 leading-relaxed">
                    {ROLE_CONFIG[myRole].ability}
                  </p>
                </div>

                {myRole === 'werewolf' && otherWolves.length > 0 && (
                  <div className="mt-4 p-3.5 bg-rose-50 rounded-2xl border border-rose-200 text-left">
                    <p className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                      <span>🐺</span> หมาป่าร่วมฝูงของคุณคือ:
                    </p>
                    <p className="text-sm font-black text-rose-900 mt-1">
                      {otherWolves.map((id) => playersMap[id]?.name).join(', ')}
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </Card>

          {/* Start Night button available for Host and players */}
          <div className="w-full">
            {isHost ? (
              <Button size="lg" className="w-full py-6 text-lg font-black shadow-lg" onClick={handleStartNight}>
                เข้าสู่คืนแรก (Night 1) 🌙
              </Button>
            ) : (
              <div className="text-center space-y-2">
                <p className="text-slate-400 text-sm">รอหัวหน้าห้องกดเริ่มคืนแรก...</p>
                <Button size="sm" variant="outline" className="text-xs" onClick={handleStartNight}>
                  หรือแตะที่นี่เพื่อเข้าสู่คืนแรกทันที 🌙
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── PHASE 2: NIGHT PHASE ─────────────────────────── */}
      {gameState.phase === 'night' && (
        <div className="w-full space-y-6">
          <div className="text-center">
            <span className="text-5xl mb-2 block animate-pulse">🌙</span>
            <h3 className="text-2xl font-black text-indigo-200">คืนอันมืดมิด</h3>
            <p className="text-slate-400 text-xs mt-1">ทุกคนหลับตาลง... ผู้มีพลังพิเศษกำลังตื่นขึ้นมาทำหน้าที่</p>
          </div>

          <div className="p-6 bg-slate-800/90 rounded-3xl border border-slate-700">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-700">
              <span className="text-4xl">{ROLE_CONFIG[myRole].icon}</span>
              <div>
                <span className="text-xs text-indigo-300 font-bold block">บทบาทของคุณ</span>
                <h4 className="font-black text-xl text-white">{ROLE_CONFIG[myRole].name}</h4>
              </div>
            </div>

            {/* WEREWOLF ACTION */}
            {myRole === 'werewolf' && isMyAlive && (
              <div>
                <p className="text-rose-300 text-sm mb-4 font-bold flex items-center gap-1.5">
                  <Crosshair className="w-4 h-4" /> 🐺 เลือกเหยื่อ 1 คนเพื่อสังหารในคืนนี้:
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {livingPlayers.map((id) => (
                    <button
                      key={id}
                      onClick={() => handleWolfKill(id)}
                      className={`p-3.5 rounded-2xl border text-sm font-bold transition-all ${
                        gameState.nightVictim === id
                          ? 'bg-rose-600 border-rose-400 text-white shadow-lg ring-2 ring-rose-400'
                          : 'bg-slate-700/80 border-slate-600 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {playersMap[id]?.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* SEER ACTION */}
            {myRole === 'seer' && isMyAlive && (
              <div>
                <p className="text-purple-300 text-sm mb-4 font-bold flex items-center gap-1.5">
                  <Eye className="w-4 h-4" /> 🔮 เลือกผู้เล่น 1 คนเพื่อส่องดูบทบาทลับ:
                </p>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  {livingPlayers
                    .filter((id) => id !== playerId)
                    .map((id) => (
                      <button
                        key={id}
                        onClick={() => handleSeerPeek(id)}
                        className="p-3.5 rounded-2xl border bg-slate-700/80 border-slate-600 text-slate-200 hover:bg-slate-700 text-sm font-bold"
                      >
                        {playersMap[id]?.name}
                      </button>
                    ))}
                </div>

                {seerInsight && (
                  <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="p-4 bg-purple-900/80 rounded-2xl border border-purple-500">
                    <p className="text-purple-200 text-sm font-bold">
                      🔮 ผลการหยั่งรู้: <strong className="text-white">{seerInsight.name}</strong> คือ{' '}
                      <span className="text-amber-300 underline font-black">{ROLE_CONFIG[seerInsight.role].name}</span>
                    </p>
                  </motion.div>
                )}
              </div>
            )}

            {/* BODYGUARD ACTION */}
            {myRole === 'bodyguard' && isMyAlive && (
              <div>
                <p className="text-blue-300 text-sm mb-4 font-bold flex items-center gap-1.5">
                  <Shield className="w-4 h-4" /> 🛡️ เลือกผู้เล่น 1 คนที่คุณต้องการปกป้อง:
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {livingPlayers.map((id) => (
                    <button
                      key={id}
                      onClick={() => handleBodyguardProtect(id)}
                      className={`p-3.5 rounded-2xl border text-sm font-bold transition-all ${
                        gameState.nightProtected === id
                          ? 'bg-blue-600 border-blue-400 text-white shadow-lg ring-2 ring-blue-400'
                          : 'bg-slate-700/80 border-slate-600 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {playersMap[id]?.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* WITCH ACTION */}
            {myRole === 'witch' && isMyAlive && (
              <div className="space-y-4">
                <p className="text-emerald-300 text-sm font-bold">🧙‍♀️ คืนนี้ยาของคุณพร้อมใช้งาน:</p>

                {/* Heal potion */}
                <div className="p-4 bg-slate-900/80 rounded-2xl border border-emerald-500/50">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-emerald-300 flex items-center gap-1">
                      <HeartPulse className="w-4 h-4" /> ยาชุบชีวิต (1 ครั้ง)
                    </span>
                    <span className="text-[11px] text-slate-400">{gameState.witchHealUsed ? 'ใช้ไปแล้ว ❌' : 'พร้อมใช้ ✅'}</span>
                  </div>
                  {gameState.nightVictim ? (
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-xs text-rose-300">
                        เหยื่อคืนนี้คือ: <strong>{playersMap[gameState.nightVictim]?.name}</strong>
                      </span>
                      <Button
                        size="sm"
                        disabled={gameState.witchHealUsed || gameState.nightHealed}
                        onClick={handleWitchHeal}
                        className="bg-emerald-600 hover:bg-emerald-700 text-xs"
                      >
                        {gameState.nightHealed ? 'ชุบชีวิตแล้ว' : 'ใช้ยาชุบชีวิต'}
                      </Button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">ยังไม่มีเหยื่อในคืนนี้</p>
                  )}
                </div>

                {/* Poison potion */}
                <div className="p-4 bg-slate-900/80 rounded-2xl border border-rose-500/50">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-rose-300 flex items-center gap-1">
                      <FlaskConical className="w-4 h-4" /> ยาพิษ (1 ครั้ง)
                    </span>
                    <span className="text-[11px] text-slate-400">{gameState.witchPoisonUsed ? 'ใช้ไปแล้ว ❌' : 'พร้อมใช้ ✅'}</span>
                  </div>
                  {!gameState.witchPoisonUsed && (
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {livingPlayers.map((id) => (
                        <button
                          key={id}
                          onClick={() => handleWitchPoison(id)}
                          className={`p-2 rounded-xl border text-xs font-bold ${
                            gameState.nightPoisoned === id
                              ? 'bg-rose-600 border-rose-400 text-white'
                              : 'bg-slate-700 border-slate-600 text-slate-300'
                          }`}
                        >
                          วางยา {playersMap[id]?.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Villager / Hunter / Spectator Sleeping */}
            {(myRole === 'villager' || myRole === 'hunter' || !isMyAlive) && (
              <div className="py-8 text-center">
                <span className="text-4xl mb-2 block">😴</span>
                <p className="text-slate-300 text-sm font-medium">คุณกำลังนอนหลับอย่างสงบ...</p>
                <p className="text-xs text-slate-500 mt-1">รอเสียงระฆังยามเช้าดังขึ้น</p>
              </div>
            )}
          </div>

          <div className="w-full">
            <Button
              size="lg"
              className="w-full py-6 text-lg font-black bg-amber-500 hover:bg-amber-600 text-slate-900 shadow-xl"
              onClick={handleResolveNight}
            >
              สิ้นสุดค่ำคืน ปลุกทุกคนเข้าสู่รุ่งเช้า ☀️
            </Button>
          </div>
        </div>
      )}

      {/* ─── PHASE 3: DAWN ANNOUNCEMENT ─────────────────── */}
      {gameState.phase === 'day_announcement' && (
        <div className="w-full space-y-6">
          <Card className="p-8 text-center bg-white border border-slate-100 shadow-xl rounded-3xl">
            <span className="text-6xl mb-4 block animate-bounce">☀️</span>
            <h3 className="text-3xl font-black text-slate-900 mb-2">รุ่งเช้ามาถึงแล้ว</h3>

            {gameState.nightDeaths.length > 0 ? (
              <div className="my-6 p-6 bg-rose-50 rounded-3xl border border-rose-200">
                <Skull className="w-12 h-12 text-rose-500 mx-auto mb-2" />
                <h4 className="text-xl font-bold text-rose-900">
                  {gameState.nightDeaths.map((id) => playersMap[id]?.name).join(', ')} เสียชีวิตในคืนที่ผ่านมา! 💀
                </h4>
                <p className="text-rose-600 text-xs mt-1">ผู้เล่นที่เสียชีวิตจะกลายเป็นวิญญาณ ไม่สามารถร่วมโหวตได้</p>
              </div>
            ) : gameState.dayExecuted ? (
              <div className="my-6 p-6 bg-amber-50 rounded-3xl border border-amber-200">
                <Vote className="w-12 h-12 text-amber-600 mx-auto mb-2" />
                <h4 className="text-xl font-bold text-amber-900">
                  {playersMap[gameState.dayExecuted]?.name} ถูกโหวตประหารในวันนี้! ⚖️
                </h4>
                <p className="text-amber-700 text-xs mt-1">
                  บทบาทจริงคือ: <strong>{ROLE_CONFIG[gameState.roles[gameState.dayExecuted] || 'villager'].name}</strong>
                </p>
              </div>
            ) : (
              <div className="my-6 p-6 bg-emerald-50 rounded-3xl border border-emerald-200">
                <Shield className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
                <h4 className="text-xl font-bold text-emerald-900">เมื่อคืนนี้ไม่มีใครตาย! ทุกคนปลอดภัยดี 🎉</h4>
              </div>
            )}
          </Card>

          <Button size="lg" className="w-full py-6 text-lg font-black" onClick={handleStartVote}>
            เปิดการอภิปรายและโหวตประหาร 🗳️
          </Button>
        </div>
      )}

      {/* ─── PHASE 4: DAY VOTE ───────────────────────────── */}
      {gameState.phase === 'day_vote' && (
        <div className="w-full space-y-6">
          <Card className="p-6 text-center bg-white border border-slate-100 shadow-xl rounded-3xl">
            <h3 className="text-2xl font-black text-slate-900 mb-1">การโหวตประหาร 🗳️</h3>
            <p className="text-slate-500 text-xs mb-6">พูดคุยถกเถียง แล้วเลือกแตะโหวตผู้ต้องสงสัยว่าเป็นหมาป่า</p>

            <div className="grid grid-cols-2 gap-3">
              {livingPlayers.map((id) => {
                const isSelected = gameState.dayVotes[playerId] === id;
                const voteCount = Object.values(gameState.dayVotes).filter((tId) => tId === id).length;

                return (
                  <button
                    key={id}
                    onClick={() => handleDayVote(id)}
                    disabled={!isMyAlive}
                    className={`p-4 rounded-2xl border-2 flex flex-col items-center transition-all ${
                      isSelected
                        ? 'bg-rose-50 border-rose-500 ring-2 ring-rose-500/20'
                        : 'bg-white border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <Avatar name={playersMap[id]?.name || 'Player'} size="md" className="mb-2" />
                    <span className="font-bold text-slate-800 text-sm truncate max-w-full">{playersMap[id]?.name}</span>
                    <span className="text-xs font-black text-rose-600 bg-rose-100 px-2 py-0.5 rounded-full mt-2">
                      {voteCount} โหวต 🗳️
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Button
            size="lg"
            className="w-full py-6 text-lg font-black bg-rose-600 hover:bg-rose-700 text-white shadow-xl"
            onClick={handleResolveVote}
          >
            สรุปผลและตัดสินการโหวตประหาร ⚖️
          </Button>
        </div>
      )}

      {/* ─── PHASE 4.5: HUNTER REVENGE ───────────────────── */}
      {gameState.phase === 'hunter_revenge' && (
        <div className="w-full space-y-6">
          <Card className="p-8 text-center bg-amber-500 text-white shadow-xl rounded-3xl">
            <span className="text-6xl mb-4 block animate-bounce">🏹</span>
            <h3 className="text-3xl font-black mb-2">นายพรานลั่นไกสังหาร!</h3>
            <p className="text-amber-100 text-sm mb-6">
              {isHunterShooting ? 'คุณคือนายพราน! เลือกยิงผู้เล่น 1 คนให้ตายตามไปด้วยทันที:' : 'นายพรานกำลังเลือกเป้าหมายที่จะยิง...'}
            </p>

            {isHunterShooting && (
              <div className="grid grid-cols-2 gap-3">
                {livingPlayers.map((id) => (
                  <button
                    key={id}
                    onClick={() => handleHunterShoot(id)}
                    className="p-4 bg-white text-slate-900 rounded-2xl font-black text-sm hover:bg-amber-100 transition-all shadow-md"
                  >
                    🎯 ยิง {playersMap[id]?.name}
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ─── PHASE 5: GAME OVER ──────────────────────────── */}
      {gameState.phase === 'game_over' && (
        <div className="w-full space-y-6">
          <Card className="p-8 text-center bg-white border border-slate-100 shadow-2xl rounded-3xl">
            <Award className="w-16 h-16 text-amber-500 mx-auto mb-3 animate-bounce" />
            <h3 className="text-4xl font-black text-slate-900 my-2">
              {gameState.winner === 'villagers' ? '🎉 ฝ่ายชาวบ้านชนะ!' : '🐺 ฝ่ายมนุษย์หมาป่าชนะ!'}
            </h3>
            <p className="text-slate-500 text-sm mb-6">
              {gameState.winner === 'villagers'
                ? 'ชาวบ้านสามารถกำจัดมนุษย์หมาป่าได้หมดสิ้น หมู่บ้านกลับสู่ความสงบสุข'
                : 'หมาป่าสามารถยึดครองหมู่บ้านได้สำเร็จ! 🐺'}
            </p>

            <h4 className="font-bold text-slate-700 text-left mb-3">เปิดเผยบทบาทจริงของทุกคน:</h4>
            <div className="space-y-2">
              {playerIds.map((id) => (
                <div key={id} className="flex justify-between items-center p-3 bg-slate-50 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <Avatar name={playersMap[id]?.name || 'Player'} size="sm" />
                    <span className="font-bold text-slate-800">{playersMap[id]?.name}</span>
                  </div>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full border ${ROLE_CONFIG[gameState.roles[id] || 'villager'].teamColor}`}>
                    {ROLE_CONFIG[gameState.roles[id] || 'villager'].name}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <div className="space-y-3">
            {isHost ? (
              <>
                <Button size="lg" className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg" onClick={distributeRoles}>
                  <RotateCcw className="w-5 h-5 mr-2" /> เริ่มเล่นใหม่อีกรอบ 🎮
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full py-4 text-xs font-bold border-slate-200 text-slate-700 hover:bg-slate-50"
                  onClick={() => finishGame()}
                >
                  <Award className="w-4 h-4 mr-1.5 text-amber-500" /> ดูสรุปผลการแข่งขัน 🏆
                </Button>
              </>
            ) : (
              <p className="text-sm text-slate-400 text-center font-medium py-4">
                ⏳ รอหัวหน้าห้องเริ่มเกมใหม่หรือดูสรุปผล...
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
