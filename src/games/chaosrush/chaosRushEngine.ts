/**
 * CHAOS RUSH — 3–6 Player Party Competitive Microgame Engine
 * Phase 17.1: Fun, Flow, Pacing, Comebacks, Risk/Reward & Match Narrative Arc
 */

export type MicrogameType =
  | 'TAP_FRENZY'
  | 'DODGE_DROP'
  | 'COLOR_GRAB'
  | 'HOT_POTATO'
  | 'CROWD_PUSH'
  | 'SAFE_TILE'
  | 'TARGET_SNAP'
  | 'MEMORY_BLAST'
  | 'RACE_LINE'
  | 'BALANCE_BREAK'
  | 'STEAL_THE_STAR'
  | 'LAST_SECOND';

export type MatchStoryPhase =
  | 'MATCH_INTRO'
  | 'WARM_UP'
  | 'CHAOS'
  | 'RIVALRY'
  | 'COMEBACK'
  | 'FINAL_CHAOS'
  | 'PODIUM';

export interface MicrogameDef {
  type: MicrogameType;
  title: string;
  emoji: string;
  category: 'Reaction' | 'Movement' | 'Strategy' | 'Chaos' | 'Precision';
  targetGoal: string;
  controlGuide: string;
  durationSec: number;
  supportsDoubleOrNothing?: boolean;
}

export const MICROGAMES: Record<MicrogameType, MicrogameDef> = {
  TAP_FRENZY: {
    type: 'TAP_FRENZY',
    title: 'กดรัวสายฟ้า ⚡',
    emoji: '⚡',
    category: 'Reaction',
    targetGoal: 'กดปุ่มสายฟ้าทำคอมโบให้ได้จำนวนครั้งสูงสุด',
    controlGuide: 'แตะปุ่มสายฟ้าที่เด้งไปมา + รักษาคอมโบ',
    durationSec: 10,
    supportsDoubleOrNothing: true,
  },
  DODGE_DROP: {
    type: 'DODGE_DROP',
    title: 'หลบอุกกาบาต ☄️',
    emoji: '☄️',
    category: 'Movement',
    targetGoal: 'สังเกตวงเตือนภัยแล้วหลบอุกกาบาตให้นานที่สุด',
    controlGuide: 'ใช้ปุ่มลูกศร / แตะเพื่อเดินหลบวงสีแดง',
    durationSec: 12,
  },
  COLOR_GRAB: {
    type: 'COLOR_GRAB',
    title: 'แย่งโซนสีและรูปทรง 🎨',
    emoji: '🎨',
    category: 'Movement',
    targetGoal: 'วิ่งไปยืนบนโซนสีและรูปทรงที่หน้าจอกำหนด',
    controlGuide: 'เดินไปยังช่องสี/สัญลักษณ์ที่ถูกต้อง',
    durationSec: 12,
  },
  HOT_POTATO: {
    type: 'HOT_POTATO',
    title: 'ส่งต่อระเบิดเวลา 💣',
    emoji: '💣',
    category: 'Chaos',
    targetGoal: 'รีบส่งต่อระเบิดให้เพื่อนก่อนระเบิดตู้ม!',
    controlGuide: 'แตะเลือกเพื่อนเพื่อโยนระเบิดใส่',
    durationSec: 15,
  },
  CROWD_PUSH: {
    type: 'CROWD_PUSH',
    title: 'ผลักตกเวที 🥊',
    emoji: '🥊',
    category: 'Chaos',
    targetGoal: 'พุ่งชนและผลักคู่แข่งให้ออกนอกวงสนามพลังงาน',
    controlGuide: 'เดินพุ่งชน + กดพุ่งตัวกระแทก',
    durationSec: 15,
  },
  SAFE_TILE: {
    type: 'SAFE_TILE',
    title: 'เลือกช่องปลอดภัย 🟩',
    emoji: '🟩',
    category: 'Strategy',
    targetGoal: 'เลือกยืนบนช่องปลอดภัยสีเขียวก่อนพื้นพังทลาย',
    controlGuide: 'เดินหรือแตะเลือกช่อง 1-4 (เลือกเร็วได้โบนัส)',
    durationSec: 10,
    supportsDoubleOrNothing: true,
  },
  TARGET_SNAP: {
    type: 'TARGET_SNAP',
    title: 'ยิงเป้าสายฟ้า 🎯',
    emoji: '🎯',
    category: 'Precision',
    targetGoal: 'ยิงเป้าหมายสีทอง (ระวังเป้าหลอกสีแดง!)',
    controlGuide: 'แตะเป้าหมายสีทองที่สว่างขึ้น',
    durationSec: 10,
    supportsDoubleOrNothing: true,
  },
  MEMORY_BLAST: {
    type: 'MEMORY_BLAST',
    title: 'จำลำดับสัญลักษณ์ 🧠',
    emoji: '🧠',
    category: 'Precision',
    targetGoal: 'จดจำลำดับ 4 สัญลักษณ์แล้วกดตามให้แม่นยำ',
    controlGuide: 'แตะสัญลักษณ์ตามลำดับที่จำได้',
    durationSec: 12,
  },
  RACE_LINE: {
    type: 'RACE_LINE',
    title: 'วิ่งแข่งทะลุเส้นชัย 🏁',
    emoji: '🏁',
    category: 'Movement',
    targetGoal: 'เหยียบแท่นเร่งสปีดแล้วพุ่งเข้าเส้นชัยเป็นคนแรก',
    controlGuide: 'กดปุ่มวิ่งรัวๆ + เก็บไอเทมไนโตร',
    durationSec: 10,
    supportsDoubleOrNothing: true,
  },
  BALANCE_BREAK: {
    type: 'BALANCE_BREAK',
    title: 'ทรงตัวบนแท่นเอียง ⚖️',
    emoji: '⚖️',
    category: 'Movement',
    targetGoal: 'ประคองตัวละครให้อยู่ในโซนปลอดภัยตรงกลาง',
    controlGuide: 'กดปุ่มซ้าย/ขวาเพื่อต้านแรงเอียง',
    durationSec: 12,
  },
  STEAL_THE_STAR: {
    type: 'STEAL_THE_STAR',
    title: 'แย่งชิงดวงดาว ⭐',
    emoji: '⭐',
    category: 'Chaos',
    targetGoal: 'ครองดาวทองคำให้นานที่สุด (ระวังดาวหลอก)',
    controlGuide: 'เดินชนดวงดาวเพื่อเก็บ/แย่งจากเพื่อน',
    durationSec: 15,
  },
  LAST_SECOND: {
    type: 'LAST_SECOND',
    title: 'กดวินาทีสุดท้าย ⏱️',
    emoji: '⏱️',
    category: 'Reaction',
    targetGoal: 'กดปุ่มเมื่อเวลาใกล้ 0.00s ที่สุด (Perfect < 0.2s)',
    controlGuide: 'แตะปุ่มล็อกเวลาเมื่อจังหวะพอดี',
    durationSec: 10,
    supportsDoubleOrNothing: true,
  },
};

export type ComebackChoice = 'SPEED_BOOST' | 'SHIELD_GUARD' | 'DOUBLE_POINTS';

export const COMEBACK_CHOICES: { type: ComebackChoice; label: string; icon: string; desc: string }[] = [
  { type: 'SPEED_BOOST', label: 'ความเร็วสายฟ้า ⚡', icon: '⚡', desc: 'เพิ่มความเร็วและการเคลื่อนที่ 50%' },
  { type: 'SHIELD_GUARD', label: 'เกราะคุ้มกัน 🛡️', icon: '🛡️', desc: 'ป้องกันความเสียหาย / ระเบิด 1 ครั้ง' },
  { type: 'DOUBLE_POINTS', label: 'แต้มคูณสอง 🎯', icon: '🎯', desc: 'รับคะแนนของรอบนี้เพิ่มเป็น 2 เท่า!' },
];

export type PowerUpType = 'SPEED' | 'SHIELD' | 'MAGNET' | 'DASH' | 'FREEZE';

export const POWER_UPS: { type: PowerUpType; label: string; icon: string }[] = [
  { type: 'SPEED', label: 'ความเร็วสูง', icon: '⚡' },
  { type: 'SHIELD', label: 'เกราะคุ้มกัน', icon: '🛡️' },
  { type: 'MAGNET', label: 'แม่เหล็กดูดแต้ม', icon: '🧲' },
  { type: 'DASH', label: 'พุ่งตัวกระแทก', icon: '💨' },
  { type: 'FREEZE', label: 'แช่แข็งคู่แข่ง', icon: '❄️' },
];

export const QUICK_EMOTES = ['😂', '🔥', '😭', '💀', 'GG', 'NO WAY!'];

export interface HazardObject {
  id: string;
  x: number; // 0..100
  y: number; // 0..100
  size: number;
  speed: number;
  warningRadius?: number;
}

export const PLAYER_THEMES = [
  { index: 0, color: '#3b82f6', bgClass: 'bg-blue-500', borderClass: 'border-blue-300', emoji: '😎', label: 'P1' },
  { index: 1, color: '#ec4899', bgClass: 'bg-pink-500', borderClass: 'border-pink-300', emoji: '🥰', label: 'P2' },
  { index: 2, color: '#10b981', bgClass: 'bg-emerald-500', borderClass: 'border-emerald-300', emoji: '🤪', label: 'P3' },
  { index: 3, color: '#f59e0b', bgClass: 'bg-amber-500', borderClass: 'border-amber-300', emoji: '🤠', label: 'P4' },
  { index: 4, color: '#ef4444', bgClass: 'bg-red-500', borderClass: 'border-red-300', emoji: '😈', label: 'P5' },
  { index: 5, color: '#06b6d4', bgClass: 'bg-cyan-500', borderClass: 'border-cyan-300', emoji: '🤖', label: 'P6' },
];

export interface ChaosPlayerState {
  playerId: string;
  name: string;
  playerIndex: number;
  themeColor: string;
  bgClass: string;
  borderClass: string;
  avatarEmoji: string;
  score: number;
  currentRoundScore: number;
  isAlive: boolean;
  localScoreCount: number;
  comboCount: number;
  posX: number;
  posY: number;
  raceProgress?: number;
  balancePos?: number;
  chosenTile?: number | null;
  hasBomb?: boolean;
  isFrozen?: boolean;
  freezeUntil?: number;
  hasShield?: boolean;
  isDoubleOrNothing?: boolean;
  usedComeback?: boolean;
  activeComeback?: ComebackChoice;
  lastEmote?: { emote: string; timestamp: number };
}

export interface ChaosRoundData {
  roundNumber: number;
  storyPhase: MatchStoryPhase;
  isFinalChaos: boolean;
  microgame: MicrogameDef;
  seed: number;
  durationSec: number;
  phaseStartedAt: number;
  phaseDurationMs: number;
  countdownDurationMs: number;
  playDurationMs: number;
  resultDurationMs: number;
  timeRemaining: number;
  countdownSec: number;
  targetColorName?: string;
  targetColorHex?: string;
  targetShapeName?: string;
  targetSafeIndex?: number;
  targetSequence?: number[];
  activeTargetIndex?: number;
  fakeTargetIndex?: number;
  starOwnerId?: string | null;
  starLastTransferAt?: number;
  starPickupCooldownMs?: number;
  hazards?: HazardObject[];
  narrativeStoryText?: string;
}

export interface CollisionEvent {
  eventId: string;
  attackerId: string;
  targetId: string;
  knockback: number;
  timestamp: number;
}

export interface ChaosMatchState {
  matchId: string;
  matchNumber: number;
  seed: number;
  totalRounds: number;
  currentRoundIndex: number;
  phase: 'match_intro' | 'countdown' | 'playing' | 'round_result' | 'match_result';
  currentRound: ChaosRoundData;
  scores: Record<string, number>;
  players: Record<string, ChaosPlayerState>;
  recentMicrogames: MicrogameType[];
  leaderPlayerId?: string;
  narrativeLog: string[];
  lastCollisionEvent?: CollisionEvent;
  winnerPlayerId?: string;
}

/**
 * 2D Euclidean Distance calculation
 */
export function calculateDistance(
  p1: { posX: number; posY: number },
  p2: { posX: number; posY: number }
): number {
  const dx = p1.posX - p2.posX;
  const dy = p1.posY - p2.posY;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Check if player has fallen out of circular arena ring (Center 50, 50)
 */
export function calculateRingOut(posX: number, posY: number, radius = 38): boolean {
  const dx = posX - 50;
  const dy = posY - 50;
  return Math.sqrt(dx * dx + dy * dy) > radius;
}

/**
 * Calculate directional knockback impulse when attacker collides with target
 */
export function calculateKnockback(
  attacker: { posX: number; posY: number },
  target: { posX: number; posY: number },
  power = 12
): { newX: number; newY: number; isRingOut: boolean } {
  let dx = target.posX - attacker.posX;
  let dy = target.posY - attacker.posY;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist === 0) {
    dx = (Math.random() - 0.5) * 2;
    dy = (Math.random() - 0.5) * 2;
  } else {
    dx /= dist;
    dy /= dist;
  }

  const newX = Math.min(95, Math.max(5, target.posX + dx * power));
  const newY = Math.min(95, Math.max(5, target.posY + dy * power));
  const isRingOut = calculateRingOut(newX, newY);

  return { newX, newY, isRingOut };
}

/**
 * Deterministic PRNG
 */
export function createPRNG(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x9e3779b9) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    return ((z ^ (z >>> 16)) >>> 0) / 4294967296;
  };
}

const COLOR_SHAPE_OPTIONS = [
  { colorName: 'สีแดง', hex: '#ef4444', shapeName: 'วงกลม 🔴' },
  { colorName: 'สีน้ำเงิน', hex: '#3b82f6', shapeName: 'สี่เหลี่ยม 🟦' },
  { colorName: 'สีเขียว', hex: '#10b981', shapeName: 'สามเหลี่ยม 🔺' },
  { colorName: 'สีเหลือง', hex: '#f59e0b', shapeName: 'ดาว ⭐️' },
];

/**
 * Pacing: Generate balanced microgames matching the 5-phase story arc
 */
export function selectPacedMicrogames(prng: () => number, recent: MicrogameType[] = []): MicrogameType[] {
  const warmUpPool: MicrogameType[] = ['TAP_FRENZY', 'TARGET_SNAP', 'COLOR_GRAB'];
  const chaosPool: MicrogameType[] = ['DODGE_DROP', 'HOT_POTATO', 'CROWD_PUSH', 'STEAL_THE_STAR'];
  const rivalryPool: MicrogameType[] = ['CROWD_PUSH', 'STEAL_THE_STAR', 'RACE_LINE', 'BALANCE_BREAK'];
  const comebackPool: MicrogameType[] = ['SAFE_TILE', 'TARGET_SNAP', 'MEMORY_BLAST', 'LAST_SECOND'];

  const pick = (pool: MicrogameType[], exclude: MicrogameType[]) => {
    const available = pool.filter((t) => !exclude.includes(t) && !recent.includes(t));
    const fallback = pool.filter((t) => !exclude.includes(t));
    const finalPool = available.length > 0 ? available : fallback.length > 0 ? fallback : pool;
    return finalPool[Math.floor(prng() * finalPool.length)];
  };

  const g1 = pick(warmUpPool, []);
  const g2 = pick(chaosPool, [g1]);
  const g3 = pick(rivalryPool, [g1, g2]);
  const g4 = pick(comebackPool, [g1, g2, g3]);
  const g5 = 'CROWD_PUSH'; // Final Chaos Arena

  return [g1, g2, g3, g4, g5];
}

/**
 * Generate Single Microgame Round Data with Story Phase Context
 */
export function generateChaosRound(
  roundNum: number,
  isFinal: boolean,
  type: MicrogameType,
  seed: number
): ChaosRoundData {
  const prng = createPRNG(seed);
  const def = MICROGAMES[type];
  const durationSec = isFinal ? 20 : def.durationSec;

  const chosen = COLOR_SHAPE_OPTIONS[Math.floor(prng() * COLOR_SHAPE_OPTIONS.length)];

  // Story Phase Mapping
  let storyPhase: MatchStoryPhase = 'WARM_UP';
  if (roundNum === 2) storyPhase = 'CHAOS';
  if (roundNum === 3) storyPhase = 'RIVALRY';
  if (roundNum === 4) storyPhase = 'COMEBACK';
  if (roundNum === 5 || isFinal) storyPhase = 'FINAL_CHAOS';

  // Hazards for DODGE_DROP / FINAL
  const hazards: HazardObject[] = [];
  const hazardCount = isFinal ? 8 : 5;
  for (let i = 0; i < hazardCount; i++) {
    hazards.push({
      id: `h_${i}`,
      x: 10 + Math.floor(prng() * 80),
      y: -10 - Math.floor(prng() * 50),
      size: 8,
      speed: 14 + Math.floor(prng() * 14),
      warningRadius: 20,
    });
  }

  const activeTarget = Math.floor(prng() * 4);
  const fakeTarget = (activeTarget + 1 + Math.floor(prng() * 3)) % 4;

  return {
    roundNumber: roundNum,
    storyPhase,
    isFinalChaos: isFinal,
    microgame: def,
    seed,
    durationSec,
    phaseStartedAt: Date.now(),
    phaseDurationMs: 3000,
    countdownDurationMs: 3000,
    playDurationMs: durationSec * 1000,
    resultDurationMs: 3000,
    timeRemaining: durationSec,
    countdownSec: 3,
    targetColorName: chosen.colorName,
    targetColorHex: chosen.hex,
    targetShapeName: chosen.shapeName,
    targetSafeIndex: Math.floor(prng() * 4),
    targetSequence: [0, 1, 2, 3].sort(() => prng() - 0.5),
    activeTargetIndex: activeTarget,
    fakeTargetIndex: fakeTarget,
    starOwnerId: null,
    starLastTransferAt: 0,
    starPickupCooldownMs: 300,
    hazards,
    narrativeStoryText:
      storyPhase === 'WARM_UP'
        ? '⚡ อุ่นเครื่องเบาๆ วัดความเร็วปฏิกิริยา!'
        : storyPhase === 'CHAOS'
        ? '🌪️ ความโกลาหลเริ่มต้น! ระวังกับดักและส่งต่อระเบิด'
        : storyPhase === 'RIVALRY'
        ? '🥊 ศึกแย่งชิงตัวต่อตัว! ใครจะเป็นจ่าฝูง?'
        : storyPhase === 'COMEBACK'
        ? '🔥 โอกาสพลิกเกมของผู้ตามหลัง!'
        : '👑 รอบชิงชนะเลิศ FINAL CHAOS ARENA! แต้มคูณสอง!',
  };
}

/**
 * Initialize Full Chaos Rush Match State with Pacing & Story
 */
export function initializeChaosRushMatch(
  seed: number,
  playerList: { playerId: string; name: string }[],
  matchNumber: number = 1,
  recentList: MicrogameType[] = [],
  forceFirstGame?: MicrogameType
): ChaosMatchState {
  const prng = createPRNG(seed + matchNumber * 65537);
  const totalRounds = 5; // 5 Paced Rounds (Warm Up -> Chaos -> Rivalry -> Comeback -> Final)

  const chosenMicrogames = selectPacedMicrogames(prng, recentList);
  if (forceFirstGame) {
    chosenMicrogames[0] = forceFirstGame;
  }
  const firstType = chosenMicrogames[0] || 'TAP_FRENZY';
  const firstRound = generateChaosRound(1, false, firstType, Math.floor(prng() * 100000));

  const players: Record<string, ChaosPlayerState> = {};
  const scores: Record<string, number> = {};

  playerList.forEach((p, idx) => {
    scores[p.playerId] = 0;
    const theme = PLAYER_THEMES[idx % PLAYER_THEMES.length];
    players[p.playerId] = {
      playerId: p.playerId,
      name: p.name,
      playerIndex: idx,
      themeColor: theme.color,
      bgClass: theme.bgClass,
      borderClass: theme.borderClass,
      avatarEmoji: theme.emoji,
      score: 0,
      currentRoundScore: 0,
      isAlive: true,
      localScoreCount: 0,
      comboCount: 0,
      posX: 25 + (idx % 3) * 25,
      posY: 30 + Math.floor(idx / 3) * 35,
      raceProgress: 10,
      balancePos: 50,
      hasBomb: idx === 0,
    };
  });

  return {
    matchId: `chaos_${seed}_m${matchNumber}_${Date.now()}`,
    matchNumber,
    seed,
    totalRounds,
    currentRoundIndex: 0,
    phase: 'match_intro',
    currentRound: firstRound,
    scores,
    players,
    recentMicrogames: chosenMicrogames,
    narrativeLog: ['🌪️ ยินดีต้อนรับสู่ CHAOS RUSH! เริ่มต้นรอบที่ 1 WARM UP'],
  };
}

/**
 * Compute Placements with Double or Nothing and Comeback Multipliers
 */
export function computeRoundPlacements(
  players: ChaosPlayerState[],
  isFinal: boolean
): { playerId: string; placement: number; pointsAwarded: number; note?: string }[] {
  const sorted = [...players].sort((a, b) => {
    if (a.isAlive !== b.isAlive) return a.isAlive ? -1 : 1;
    return b.localScoreCount - a.localScoreCount;
  });

  const basePoints = isFinal ? [10, 6, 4, 2, 0, 0] : [5, 3, 2, 1, 0, 0];

  return sorted.map((p, idx) => {
    let pts = basePoints[idx] || 0;
    let note = '';

    // Comeback multiplier
    if (p.activeComeback === 'DOUBLE_POINTS') {
      pts *= 2;
      note = ' (🔥 Comeback x2)';
    }

    // Double or nothing evaluation
    if (p.isDoubleOrNothing) {
      if (idx <= 1 && pts > 0) {
        pts *= 2;
        note = ' (⚡ เสี่ยงคูณสองสำเร็จ!)';
      } else {
        pts = 0;
        note = ' (💥 เสี่ยงคูณสองล้มเหลว)';
      }
    }

    return {
      playerId: p.playerId,
      placement: idx + 1,
      pointsAwarded: pts,
      note,
    };
  });
}
