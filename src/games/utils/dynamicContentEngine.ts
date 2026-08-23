import type { Question, PreviousSessionSummary } from '../../types';
import { getQuestionsForGame, UniversalQuestion } from '../content/gameData';
import { contentPoolService } from '../../services/contentPoolService';
import { normalizeQuestion, buildSafeQuestion, cleanFirebasePayload } from './gameFlowUtils';
import { getGameContentConfig, ContentType } from './gameContentConfig';
import { directRoundContent, PreviousRoundDirectorMeta, PlayerPerformanceState } from './smartRoundDirector';

export interface NextRoundContentOptions {
  gameId: string;
  roomId?: string;
  gameSessionId?: string;
  sessionSeed?: string;
  round?: number;
  playerCount?: number;
  difficulty?: 'easy' | 'medium' | 'hard';
  category?: string;
  playerPerformance?: PlayerPerformanceState;
}

export interface UniversalRoundContent {
  contentId: string;
  question: string;
  options?: string[];
  optionA?: string;
  optionB?: string;
  answer?: string;
  hint?: string;
  explanation?: string;
  metadata?: {
    contentType: ContentType;
    round: number;
    roundSeed: number;
    difficulty: 'easy' | 'medium' | 'hard';
    variant: string;
    category: string;
    timeLimit?: number;
    answerPattern?: string[];
  };
}

export interface GameSession {
  gameSessionId: string;
  gameId: string;
  roomId?: string;
  seed: string;
  startedAt: number;
  usedContentIds: string[];
  contentSequence: string[];
  roundDirectorHistory: PreviousRoundDirectorMeta[];
  firstContentId?: string;
}

// In-memory active game sessions
const activeGameSessions = new Map<string, GameSession>();

// In-memory store of previous game session summaries per room
const previousRoomSessions = new Map<string, PreviousSessionSummary>();

/**
 * Generate a cryptographically secure random session seed
 */
export function createGameSessionSeed(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buffer = new Uint32Array(4);
    crypto.getRandomValues(buffer);
    return Array.from(buffer, (dec) => dec.toString(16).padStart(8, '0')).join('');
  }
  return 'seed_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now().toString(36);
}

/**
 * 32-bit FNV-1a Polynomial Hash for high-entropy deterministic round seeding
 */
export function hashSeed(seedStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

/**
 * PRNG based on round seed
 */
function createPRNG(seedStr: string) {
  let h = hashSeed(seedStr);
  return function () {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/**
 * Fisher-Yates shuffle with optional seed
 */
export function shuffleContent<T>(items: T[], seed?: string | number): T[] {
  const arr = [...items];
  const rand = seed !== undefined ? createPRNG(String(seed)) : Math.random;
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Calculates semantic similarity score between two texts (Range: 0.0 - 1.0)
 * Uses Character Bigram Dice Coefficient for accurate unspaced Thai text similarity
 */
export function contentSimilarityScore(textA: string, textB: string): number {
  if (!textA || !textB) return 0.0;
  const cleanA = textA.replace(/[\s\p{P}]/gu, '').toLowerCase();
  const cleanB = textB.replace(/[\s\p{P}]/gu, '').toLowerCase();
  if (cleanA === cleanB) return 1.0;
  if (cleanA.length <= 1 || cleanB.length <= 1) return 0.0;

  if (cleanA.includes(cleanB) || cleanB.includes(cleanA)) {
    const ratio = Math.min(cleanA.length, cleanB.length) / Math.max(cleanA.length, cleanB.length);
    if (ratio >= 0.7) return Math.min(1.0, ratio + 0.15);
  }

  const getBigrams = (str: string) => {
    const map = new Map<string, number>();
    for (let i = 0; i < str.length - 1; i++) {
      const bg = str.substring(i, i + 2);
      map.set(bg, (map.get(bg) || 0) + 1);
    }
    return map;
  };

  const bgA = getBigrams(cleanA);
  const bgB = getBigrams(cleanB);
  if (bgA.size === 0 || bgB.size === 0) return 0.0;

  let intersection = 0;
  bgA.forEach((countA, bg) => {
    if (bgB.has(bg)) {
      intersection += Math.min(countA, bgB.get(bg)!);
    }
  });

  const total = (cleanA.length - 1) + (cleanB.length - 1);
  return total > 0 ? (2.0 * intersection) / total : 0.0;
}

/**
 * Checks similarity between two texts to avoid semantic duplicates (Threshold >= 0.85)
 */
export function isSimilarContent(textA: string, textB: string): boolean {
  return contentSimilarityScore(textA, textB) >= 0.85;
}

/**
 * Calculates session similarity percentage between two sessions (Range: 0 - 100)
 */
export function calculateSessionSimilarity(
  sessionA: { firstContentId?: string; usedContentIds?: string[] },
  sessionB: { firstContentId?: string; usedContentIds?: string[] }
): number {
  if (!sessionA || !sessionB) return 0;
  const idsA = sessionA.usedContentIds || [];
  const idsB = sessionB.usedContentIds || [];
  if (idsA.length === 0 || idsB.length === 0) return 0;

  // Exact same Round 1 question
  const isSameFirst = sessionA.firstContentId && sessionB.firstContentId && sessionA.firstContentId === sessionB.firstContentId;

  // Measure positional sequence similarity
  let samePositionCount = 0;
  const minLen = Math.min(idsA.length, idsB.length);
  for (let i = 0; i < minLen; i++) {
    if (idsA[i] === idsB[i]) samePositionCount++;
  }
  const sequenceOrderSimilarity = (samePositionCount / minLen) * 100;

  if (isSameFirst && sequenceOrderSimilarity >= 60) return 100;
  return Math.round(sequenceOrderSimilarity);
}

/**
 * Validates question content structure according to Phase 27 Quality Standard
 */
export function validateContent(content: any): boolean {
  if (!content || typeof content !== 'object') return false;
  if (!content.id || typeof content.id !== 'string' || content.id.trim().length === 0) return false;
  if (!content.text || typeof content.text !== 'string' || content.text.trim().length === 0) return false;
  if (content.options !== undefined) {
    if (!Array.isArray(content.options) || content.options.length < 2) return false;
    // Check for duplicate options or invalid strings
    const optSet = new Set(content.options);
    if (optSet.size !== content.options.length) return false;
    for (const opt of content.options) {
      if (typeof opt !== 'string' || opt.trim().length === 0) return false;
    }
  }
  return true;
}

export const validateGameContent = validateContent;

// ─── 1. DEEP PROCEDURAL MATH GENERATOR (12 Variants, 500+ Combinations) ──

export function generateMathQuestion(
  round: number = 1,
  explicitDifficulty?: 'easy' | 'medium' | 'hard',
  sessionSeed?: string,
  explicitVariant?: string
): UniversalQuestion {
  let difficulty = explicitDifficulty;
  if (!difficulty) {
    if (round <= 2) difficulty = 'easy';
    else if (round <= 5) difficulty = 'medium';
    else difficulty = 'hard';
  }

  const r = Math.max(1, round);
  const seedHash = sessionSeed ? hashSeed(sessionSeed) : Math.floor(Math.random() * 1000000);
  const v1 = Math.abs((seedHash ^ (r * 7919) ^ (r * r * 1013)) % 100000);
  const v2 = Math.abs(((seedHash >>> 3) ^ (r * 3571) ^ (r * 107)) % 100000);

  const variantList = [
    'addition',
    'subtraction',
    'multiplication',
    'division',
    'percentage',
    'missing-number',
    'mixed-operation',
    'parentheses',
    'compare-numbers',
    'number-pattern',
    'true-false',
    'speed-math',
  ];
  const variant = explicitVariant || variantList[(r * 5 + (seedHash % 11)) % variantList.length];

  let text = '';
  let answerStr = '';
  let options: string[] | undefined = undefined;

  if (variant === 'addition') {
    const a = difficulty === 'easy' ? 10 + (v1 % 50) : 50 + (v1 % 200);
    const b = difficulty === 'easy' ? 5 + (v2 % 40) : 25 + (v2 % 150);
    const ans = a + b;
    text = `${a} + ${b} = ?`;
    answerStr = String(ans);
  } else if (variant === 'subtraction') {
    const b = difficulty === 'easy' ? 10 + (v2 % 40) : 30 + (v2 % 120);
    const ans = difficulty === 'easy' ? 5 + (v1 % 50) : 20 + (v1 % 100);
    const a = b + ans;
    text = `${a} − ${b} = ?`;
    answerStr = String(ans);
  } else if (variant === 'multiplication') {
    const a = difficulty === 'easy' ? 3 + (v1 % 10) : 11 + (v1 % 20);
    const b = difficulty === 'easy' ? 2 + (v2 % 10) : 4 + (v2 % 15);
    const ans = a * b;
    text = `${a} × ${b} = ?`;
    answerStr = String(ans);
  } else if (variant === 'division') {
    const divisor = difficulty === 'easy' ? 2 + (v2 % 8) : 4 + (v2 % 12);
    const ans = difficulty === 'easy' ? 3 + (v1 % 12) : 12 + (v1 % 25);
    const dividend = divisor * ans;
    text = `${dividend} ÷ ${divisor} = ?`;
    answerStr = String(ans);
  } else if (variant === 'percentage') {
    const base = difficulty === 'easy' ? 50 + ((v1 % 5) * 50) : 100 + ((v1 % 10) * 50);
    const percent = (1 + (v2 % 5)) * 10; // 10%, 20%, 30%, 40%, 50%
    const ans = (base * percent) / 100;
    text = `${percent}% ของ ${base} เท่ากับเท่าใด?`;
    answerStr = String(ans);
  } else if (variant === 'missing-number') {
    const isMult = difficulty === 'hard' || v1 % 2 === 1;
    if (isMult) {
      const a = 3 + (v1 % 12);
      const b = 4 + (v2 % 10);
      const prod = a * b;
      text = `${a} × [ ? ] = ${prod}`;
      answerStr = String(b);
    } else {
      const a = 15 + (v1 % 60);
      const b = 12 + (v2 % 50);
      const sum = a + b;
      text = `${a} + [ ? ] = ${sum}`;
      answerStr = String(b);
    }
  } else if (variant === 'mixed-operation') {
    const a = 5 + (v1 % 20);
    const b = 2 + (v2 % 8);
    const c = 3 + ((v1 + v2) % 15);
    const ans = a + (b * c);
    text = `${a} + ${b} × ${c} = ?`;
    answerStr = String(ans);
  } else if (variant === 'parentheses') {
    const a = 10 + (v1 % 30);
    const b = 5 + (v2 % 20);
    const c = 2 + ((v1 + v2) % 6);
    const ans = (a + b) * c;
    text = `(${a} + ${b}) × ${c} = ?`;
    answerStr = String(ans);
  } else if (variant === 'compare-numbers') {
    const a = 3 + (v1 % 10);
    const b = 4 + (v2 % 9);
    const c = 2 + ((v1 >>> 2) % 11);
    const d = 3 + ((v2 >>> 2) % 10);
    const left = a * b;
    const right = c * d;
    const ans = left > right ? '>' : left < right ? '<' : '=';
    text = `${a} × ${b} [ ? ] ${c} × ${d}`;
    answerStr = ans;
    options = ['>', '<', '=', '≈'];
  } else if (variant === 'number-pattern') {
    const step = 2 + (v1 % 5);
    const start = 2 + (v2 % 10);
    const isGeo = difficulty === 'hard' && v1 % 2 === 0;
    if (isGeo) {
      const rRatio = 2;
      const s = 1 + (v2 % 4);
      const p1 = s;
      const p2 = s * rRatio;
      const p3 = p2 * rRatio;
      const ans = p3 * rRatio;
      text = `ลำดับถัดไปคืออะไร: ${p1}, ${p2}, ${p3}, [ ? ]`;
      answerStr = String(ans);
    } else {
      const p1 = start;
      const p2 = p1 + step;
      const p3 = p2 + step;
      const ans = p3 + step;
      text = `ลำดับถัดไปคืออะไร: ${p1}, ${p2}, ${p3}, [ ? ]`;
      answerStr = String(ans);
    }
  } else if (variant === 'true-false') {
    const a = 6 + (v1 % 15);
    const b = 4 + (v2 % 12);
    const isCorrect = v1 % 2 === 0;
    const trueAns = a * b;
    const displayedAns = isCorrect ? trueAns : trueAns + (v2 % 2 === 0 ? 2 : -2);
    text = `${a} × ${b} = ${displayedAns} (สมการนี้ถูกต้องหรือไม่?)`;
    answerStr = isCorrect ? 'ถูกต้อง ✅' : 'ไม่ถูกต้อง ❌';
    options = ['ถูกต้อง ✅', 'ไม่ถูกต้อง ❌', 'หาค่าไม่ได้ ❓', 'ใกล้เคียง ⚠️'];
  } else {
    // Speed math
    const a = 12 + (v1 % 30);
    const b = 8 + (v2 % 25);
    const ans = a + b;
    text = `⚡ SPEED: ${a} + ${b} = ?`;
    answerStr = String(ans);
  }

  // Generate 4 dynamic multiple-choice options if not already defined
  if (!options) {
    const numAns = Number(answerStr);
    if (!isNaN(numAns)) {
      const optionsSet = new Set<string>([answerStr]);
      const deltas = [-3, -2, -1, 1, 2, 3, 5, 10, 4, 7, 8, 12, 15];
      for (const delta of deltas) {
        const candidate = String(Math.max(0, numAns + delta));
        if (candidate !== answerStr) optionsSet.add(candidate);
        if (optionsSet.size >= 4) break;
      }
      let pad = 1;
      while (optionsSet.size < 4) {
        optionsSet.add(String(numAns + 20 + pad++));
      }
      options = shuffleContent(Array.from(optionsSet), sessionSeed ? `${sessionSeed}_opts_r${r}` : undefined);
    }
  }

  return {
    id: `dyn-math-s${seedHash}-r${r}-${variant}-${v1}`,
    text,
    options,
    answer: answerStr,
    hint: `หมวด: ${variant} | ความยาก: ${difficulty.toUpperCase()}`,
  };
}

// ─── 2. QUIZ & MEMORY & REACTION GENERATORS ──────────────────────────────

export function generateQuizQuestion(
  gameId: string,
  round: number = 1,
  sessionSeed?: string,
  candidateQuestion?: UniversalQuestion
): UniversalQuestion {
  const r = Math.max(1, round);
  const q = candidateQuestion || getQuestionsForGame(gameId, 50)[(r - 1) % 50];
  const roundSeedStr = `${sessionSeed || 'quiz'}_${gameId}_r${r}`;

  let options = q.options && q.options.length > 0 ? [...q.options] : [];
  if (options.length === 0 && q.optionA && q.optionB) {
    options = [q.optionA, q.optionB];
  }

  const shuffledOptions = options.length > 0 ? shuffleContent(options, roundSeedStr) : undefined;

  return {
    id: q.id || `dyn-quiz-r${r}`,
    text: q.text,
    options: shuffledOptions,
    optionA: q.optionA,
    optionB: q.optionB,
    answer: q.answer,
    hint: q.hint,
    explanation: q.explanation,
    category: q.category,
    variantId: q.variantId,
    variantName: q.variantName,
    difficulty: q.difficulty,
    mode: q.mode,
    timeLimit: q.timeLimit,
    metadata: q.metadata,
  };
}

export function generateGuessNumberQuestion(round: number = 1, sessionSeed?: string): UniversalQuestion {
  const seedNum = sessionSeed ? hashSeed(sessionSeed) : Math.floor(Math.random() * 1000);
  const r = Math.max(1, round);
  const variant = (r * 73 + seedNum * 19) % 1000;
  const maxRange = round <= 3 ? 30 : round <= 6 ? 50 : 100;
  const target = Math.max(1, (variant % maxRange) + 1);
  const isEven = target % 2 === 0;

  return {
    id: `dyn-gn-s${seedNum}-r${r}-${target}`,
    text: `ทายตัวเลขปริศนาช่วง (1 - ${maxRange})`,
    hint: `คำใบ้: เป็นเลข${isEven ? 'คู่' : 'คี่'} ${target >= maxRange / 2 ? 'ช่วงบน' : 'ช่วงล่าง'}`,
    answer: String(target),
  };
}

export function generateMemoryMatchQuestion(round: number = 1, sessionSeed?: string): UniversalQuestion {
  const fruitEmojis = ['🍎', '🍌', '🍇', '🍓', '🍊', '🍉', '🍍', '🍑', '🍒', '🥝', '🥑', '🥥'];
  const r = Math.max(1, round);
  const seed = `${sessionSeed || 'mm'}_r${r}`;
  const shuffled = shuffleContent(fruitEmojis, seed);
  const count = round <= 3 ? 3 : round <= 6 ? 4 : 5;
  const sequence = shuffled.slice(0, count);

  const targetIdx = (r * 7 + (sessionSeed?.length || 3)) % count;
  const targetFruit = sequence[targetIdx];
  const positionName = ['แรก', 'ที่สอง', 'ที่สาม', 'ที่สี่', 'สุดท้าย'][targetIdx] || `ที่ ${targetIdx + 1}`;

  const distractors = fruitEmojis.filter((f) => f !== targetFruit).slice(0, 3);
  const options = shuffleContent([targetFruit, ...distractors], `${seed}_opts`);

  return {
    id: `dyn-mm-s${hashSeed(sessionSeed || 'd')}-r${r}-${targetIdx}`,
    text: `จำลำดับ: ${sequence.join(' ')} (ผลไม้อัน${positionName} คืออะไร?)`,
    options,
    answer: targetFruit,
  };
}

export function generateReactionQuestion(round: number = 1, sessionSeed?: string): UniversalQuestion {
  const r = Math.max(1, round);
  const seedHash = sessionSeed ? hashSeed(sessionSeed) : 12345;
  const colors = ['🔴 สีแดง', '🔵 สีน้ำเงิน', '🟢 สีเขียว', '🟡 สีเหลือง', '🟣 สีม่วง', '🟠 สีส้ม'];
  const targetIdx = (r * 7 + seedHash) % colors.length;
  const targetColor = colors[targetIdx];
  const shuffledOptions = shuffleContent(colors.slice(0, 4), `${sessionSeed}_reaction_r${r}`);

  return {
    id: `dyn-reaction-s${seedHash}-r${r}-${targetIdx}`,
    text: `กดปุ่ม "${targetColor}" ให้เร็วที่สุด!`,
    options: shuffledOptions,
    answer: targetColor,
    hint: 'ความเร็วและความแม่นยำคือหัวใจ',
  };
}

export function generateColorClashQuestion(round: number = 1, sessionSeed?: string): UniversalQuestion {
  const r = Math.max(1, round);
  const seedHash = sessionSeed ? hashSeed(sessionSeed) : 54321;
  const names = ['แดง', 'น้ำเงิน', 'เขียว', 'เหลือง'];
  const displayIdx = (r * 3 + seedHash) % names.length;
  const inkIdx = (r * 5 + (seedHash >>> 2)) % names.length;
  const match = displayIdx === inkIdx;
  const options = ['ตรงกัน 👍', 'ไม่ตรงกัน ❌'];
  const answer = match ? 'ตรงกัน 👍' : 'ไม่ตรงกัน ❌';

  return {
    id: `dyn-cc-s${seedHash}-r${r}-${displayIdx}-${inkIdx}`,
    text: `คำว่า "${names[displayIdx]}" ตัวอักษรสี "${names[inkIdx]}" (ความหมายตรงกับสีหรือไม่?)`,
    options,
    answer,
    hint: 'ระวังสมองสับสนระหว่างชื่อสีกับสีตัวอักษร',
  };
}

export function generateFastTypingQuestion(round: number = 1, sessionSeed?: string): UniversalQuestion {
  const r = Math.max(1, round);
  const seedHash = sessionSeed ? hashSeed(sessionSeed) : 98765;
  const phrases = [
    'กินคาวไม่กินหวานสันดานไพร่',
    'เช้าฟาดผัดฟัก เย็นฟาดฟักผัด',
    'ยานัตถุ์หมอชิต ยานัตถุ์หมอชิด',
    'ชามขาวคว่ำเช้า ชามขวาคว่ำค่ำ',
    'หมูกินหมูกระทะบนกระทะร้อน',
    'ยายกินลำไยน้ำลายยายไหลย้อย',
    'กาน้ำร้อนวางบนเตาร้อนๆ',
    'รถไฟความเร็วสูงแล่นฉิว',
  ];
  const phraseIdx = (r * 3 + seedHash) % phrases.length;
  const phrase = phrases[phraseIdx];

  return {
    id: `dyn-type-s${seedHash}-r${r}-${phraseIdx}`,
    text: `พิมพ์ข้อความนี้ให้ไวที่สุด: "${phrase}"`,
    answer: phrase,
    hint: 'ห้ามพิมพ์ผิดแม้แต่ตัวเดียว',
  };
}

export function generateHigherOrLowerQuestion(round: number = 1, sessionSeed?: string): UniversalQuestion {
  const r = Math.max(1, round);
  const seedHash = sessionSeed ? hashSeed(sessionSeed) : 11223;
  const baseNum = 10 + ((r * 11 + seedHash) % 80);
  const nextDelta = ((r * 7 + (seedHash >>> 3)) % 15) - 7;
  const nextNum = baseNum + (nextDelta === 0 ? 3 : nextDelta);
  const isHigher = nextNum > baseNum;
  const answer = isHigher ? 'สูงกว่า 📈' : 'ต่ำกว่า 📉';

  return {
    id: `dyn-hol-s${seedHash}-r${r}-${baseNum}`,
    text: `ตัวเลขปัจจุบันคือ [ ${baseNum} ] ตัวเลขถัดไปจะสูงกว่าหรือต่ำกว่า?`,
    options: ['สูงกว่า 📈', 'ต่ำกว่า 📉'],
    answer,
    hint: `เลขถัดไปคือ ${nextNum}`,
  };
}

export function generateRPSQuestion(round: number = 1, sessionSeed?: string): UniversalQuestion {
  const r = Math.max(1, round);
  const seedHash = sessionSeed ? hashSeed(sessionSeed) : 33445;
  const choices = ['ค้อน ✊', 'กระดาษ ✋', 'กรรไกร ✌️'];
  const botIdx = (r * 5 + seedHash) % choices.length;
  const botChoice = choices[botIdx];
  const winIndex = (botIdx + 1) % choices.length;
  const winningChoice = choices[winIndex];

  return {
    id: `dyn-rps-s${seedHash}-r${r}-${botIdx}`,
    text: `คู่ต่อสู้กำลังจะออก "${botChoice}" ออกอะไรเพื่อชนะ?`,
    options: shuffleContent(choices, `${sessionSeed}_rps_r${r}`),
    answer: winningChoice,
    hint: 'ออกตามหลักจิตวิทยาเป่ายิ้งฉุบ',
  };
}

export function generateWordChainQuestion(round: number = 1, sessionSeed?: string): UniversalQuestion {
  const r = Math.max(1, round);
  const seedHash = sessionSeed ? hashSeed(sessionSeed) : 55667;
  const startingWords = ['มาลัย', 'สวรรค์', 'การบ้าน', 'ความสุข', 'เพื่อนรัก', 'ธรรมชาติ', 'ดนตรี', 'หัวใจ'];
  const startWordIdx = (r * 3 + seedHash) % startingWords.length;
  const startWord = startingWords[startWordIdx];

  return {
    id: `dyn-wc-s${seedHash}-r${r}-${startWordIdx}`,
    text: `ต่อคำศัพท์จากคำว่า "${startWord}" (ต้องขึ้นต้นด้วยเสียงสระ/พยัญชนะท้าย)`,
    hint: `คำใบ้: เช่น ${startWord} ➔ ...`,
  };
}

export function generateReverseWordsQuestion(round: number = 1, sessionSeed?: string): UniversalQuestion {
  const r = Math.max(1, round);
  const seedHash = sessionSeed ? hashSeed(sessionSeed) : 77889;
  const words = ['กล้วยไข่', 'แมวเหมียว', 'กระต่าย', 'เครื่องบิน', 'โทรศัพท์', 'ประเทศไทย', 'มิตรภาพ'];
  const idx = (r * 3 + seedHash) % words.length;
  const word = words[idx];
  const reversed = word.split('').reverse().join('');

  return {
    id: `dyn-rev-s${seedHash}-r${r}-${idx}`,
    text: `อ่านคำกลับหลัง: "${reversed}" คือคำว่าอะไร?`,
    answer: word,
    hint: 'ถอดรหัสคำกลับหลังให้ถูกต้อง',
  };
}

export function generateCategoryBattleQuestion(round: number = 1, sessionSeed?: string): UniversalQuestion {
  const r = Math.max(1, round);
  const seedHash = sessionSeed ? hashSeed(sessionSeed) : 99001;
  const categories = [
    'ชื่อสัตว์เลี้ยงลูกด้วยนม',
    'ชื่อประเทศในทวีปเอเชีย',
    'เมนูอาหารไทยยอดนิยม',
    'ชื่อจังหวัดในภาคเหนือ',
    'สิ่งของที่มีสีแดง',
    'เครื่องดนตรีสากล',
    'ชื่อผลไม้รสเปรี้ยว',
  ];
  const catIdx = (r * 3 + seedHash) % categories.length;
  const category = categories[catIdx];

  return {
    id: `dyn-cat-s${seedHash}-r${r}-${catIdx}`,
    text: `ประลองหมวดหมู่: "${category}" (ผลัดกันบอกคำศัพท์ในหมวด)`,
    hint: 'ห้ามพูดซ้ำกับเพื่อนในห้อง',
  };
}

// ─── 3. SESSION LIFECYCLE & DUAL-LAYER RANDOMIZATION ─────────────────────

/**
 * Starts a brand new game session (Layer A: Session Randomization)
 */
export function startNewGameSession(
  gameId: string,
  roomId?: string,
  options: { seed?: string | number; gameSessionId?: string } = {}
): GameSession {
  const gameSessionId = options.gameSessionId || `GS_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`;
  const seed = options.seed ? String(options.seed) : createGameSessionSeed();

  const prevSummary = roomId ? previousRoomSessions.get(roomId) : undefined;
  const bank = contentPoolService.getPool(gameId);

  let shuffledSequence: string[] = [];

  const config = getGameContentConfig(gameId);
  if (config.supportsProceduralGeneration) {
    for (let r = 1; r <= 30; r++) {
      shuffledSequence.push(`dyn-${gameId}-s${seed.substring(0, 6)}-r${r}`);
    }
  } else {
    let attempts = 0;
    let pool = [...bank];

    do {
      const attemptSeed = `${seed}_att${attempts}`;
      const shuffled = shuffleContent(pool, attemptSeed);
      shuffledSequence = shuffled.map((q) => q.id);
      attempts++;

      const isSameRound1 = prevSummary?.firstContentId && shuffledSequence[0] === prevSummary.firstContentId && pool.length > 1;
      const isSameSequence = prevSummary?.usedContentIds &&
        shuffledSequence.length === prevSummary.usedContentIds.length &&
        shuffledSequence.every((id, idx) => id === prevSummary.usedContentIds![idx]);

      if (!isSameRound1 && !isSameSequence) {
        break;
      }
    } while (attempts < 5);
  }

  const session: GameSession = {
    gameSessionId,
    gameId,
    roomId,
    seed,
    startedAt: Date.now(),
    usedContentIds: [],
    contentSequence: shuffledSequence,
    roundDirectorHistory: [],
    firstContentId: shuffledSequence[0],
  };

  activeGameSessions.set(gameSessionId, session);
  if (roomId) {
    activeGameSessions.set(`room_${roomId}`, session);
  }

  return session;
}

/**
 * Retrieves the active session or creates one if missing
 */
export function getOrCreateGameSession(gameId: string, roomId?: string, gameSessionId?: string): GameSession {
  if (gameSessionId && activeGameSessions.has(gameSessionId)) {
    return activeGameSessions.get(gameSessionId)!;
  }
  if (roomId && activeGameSessions.has(`room_${roomId}`)) {
    const session = activeGameSessions.get(`room_${roomId}`)!;
    if (session.gameId === gameId) return session;
  }
  return startNewGameSession(gameId, roomId);
}

// ─── 4. UNIVERSAL DYNAMIC ROUND CONTENT ENGINE API ───────────────────────

/**
 * Universal Entry Point: Generates non-repeating, varied content for each round (Layer B)
 * Orchestrated by Smart Round Director
 */
export function getNextRoundContent(options: NextRoundContentOptions): UniversalRoundContent {
  const { gameId, roomId, gameSessionId, sessionSeed, round = 1, playerCount, difficulty, playerPerformance } = options;
  const session = getOrCreateGameSession(gameId, roomId, gameSessionId);
  const activeSeed = sessionSeed || session.seed;
  const roundSeed = hashSeed(`${activeSeed}_${gameId}_r${round}`);

  const config = getGameContentConfig(gameId);

  // Consult Smart Round Director for multi-factor variation
  const directorDecision = directRoundContent({
    gameId,
    gameSessionId: session.gameSessionId,
    sessionSeed: activeSeed,
    round,
    playerCount,
    previousRounds: session.roundDirectorHistory,
    playerPerformance,
  });

  const effectiveDifficulty = difficulty || directorDecision.difficulty;
  const effectiveVariant = directorDecision.variant;

  let rawContent: UniversalQuestion;

  if (config.contentType === 'MATH') {
    rawContent = generateMathQuestion(round, effectiveDifficulty, activeSeed, effectiveVariant);
  } else if (config.contentType === 'MEMORY' && gameId === 'memory-match') {
    rawContent = generateMemoryMatchQuestion(round, activeSeed);
  } else if (config.contentType === 'MEMORY' && gameId === 'guess-the-number') {
    rawContent = generateGuessNumberQuestion(round, activeSeed);
  } else if (config.contentType === 'REACTION' && gameId === 'reaction-duel') {
    rawContent = generateReactionQuestion(round, activeSeed);
  } else if (config.contentType === 'REACTION' && gameId === 'color-clash') {
    rawContent = generateColorClashQuestion(round, activeSeed);
  } else if (config.contentType === 'REACTION' && gameId === 'fast-typing') {
    rawContent = generateFastTypingQuestion(round, activeSeed);
  } else if (config.contentType === 'CHOICE' && gameId === 'higher-or-lower') {
    rawContent = generateHigherOrLowerQuestion(round, activeSeed);
  } else if (config.contentType === 'CHOICE' && gameId === 'rock-paper-scissors-duel') {
    rawContent = generateRPSQuestion(round, activeSeed);
  } else if (config.contentType === 'WORD' && gameId === 'word-chain') {
    rawContent = generateWordChainQuestion(round, activeSeed);
  } else if (config.contentType === 'WORD' && gameId === 'reverse-words') {
    rawContent = generateReverseWordsQuestion(round, activeSeed);
  } else if (config.contentType === 'WORD' && gameId === 'category-battle') {
    rawContent = generateCategoryBattleQuestion(round, activeSeed);
  } else {
    // Bank-driven content (QUIZ, CHOICE, PROMPT, WORD, CHALLENGE, SOCIAL)
    const bank = contentPoolService.getPool(gameId);
    const usedSet = new Set(session.usedContentIds);

    let nextId = session.contentSequence.find((id) => !usedSet.has(id));
    if (!nextId) {
      session.usedContentIds = [];
      nextId = session.contentSequence[0];
    }

    const candidate = bank.find((q) => q.id === nextId) || bank[0] || {
      id: `dyn-${gameId}-r${round}`,
      text: `คำถามสำหรับรอบที่ ${round}`,
    };

    if (config.contentType === 'QUIZ') {
      rawContent = generateQuizQuestion(gameId, round, activeSeed, candidate);
    } else {
      rawContent = candidate;
    }
  }

  // Quality Validation check
  if (!validateContent(rawContent)) {
    // Safe fallback to first bank item normalized
    const fallbackBank = getQuestionsForGame(gameId, 10);
    rawContent = fallbackBank[0] || {
      id: `dyn-fb-${gameId}-r${round}`,
      text: `คำถามรอบที่ ${round}`,
    };
  }

  // Register history & used content ID
  session.usedContentIds.push(rawContent.id);
  session.roundDirectorHistory.push({
    round,
    difficulty: effectiveDifficulty,
    variant: effectiveVariant,
    category: directorDecision.category,
  });

  const safeQuestion = normalizeQuestion(rawContent);

  return {
    contentId: safeQuestion.id,
    question: safeQuestion.text,
    options: safeQuestion.options,
    optionA: safeQuestion.optionA,
    optionB: safeQuestion.optionB,
    answer: safeQuestion.answer,
    hint: safeQuestion.hint,
    explanation: safeQuestion.explanation,
    metadata: {
      contentType: config.contentType,
      round,
      roundSeed,
      difficulty: effectiveDifficulty,
      variant: effectiveVariant,
      category: directorDecision.category,
      timeLimit: directorDecision.timeLimit,
      answerPattern: directorDecision.answerPattern,
      ...(rawContent.metadata || {}),
    },
  };
}

/**
 * Concludes a game session and saves summary for anti-repeat comparison on next session
 */
export function endGameSession(gameSessionId: string, roomId?: string): void {
  const session = activeGameSessions.get(gameSessionId);
  if (session) {
    const summary: PreviousSessionSummary = {
      gameId: session.gameId,
      gameSessionId: session.gameSessionId,
      firstContentId: session.firstContentId || session.usedContentIds[0],
      usedContentIds: [...session.usedContentIds],
      endedAt: Date.now(),
    };
    if (session.roomId || roomId) {
      previousRoomSessions.set(session.roomId || roomId!, summary);
    }
    activeGameSessions.delete(gameSessionId);
  }
}

/**
 * Creates a rematch session within a room with guaranteed fresh random sequence
 */
export function createRematchSession(roomId: string, gameId: string): GameSession {
  endGameSession(`room_${roomId}`, roomId);
  return startNewGameSession(gameId, roomId);
}

/**
 * Gets previous session summary for a room
 */
export function getPreviousSessionSummary(roomId: string): PreviousSessionSummary | null {
  return previousRoomSessions.get(roomId) || null;
}

/**
 * Translates technical variant IDs into user-friendly Thai display names for UI badges
 */
export function getVariantDisplayName(variantId?: string): string {
  if (!variantId || variantId === 'standard') return 'โหมดทั่วไป';
  const displayMap: Record<string, string> = {
    'addition': 'บวกเลข ➕',
    'subtraction': 'ลบเลข ➖',
    'multiplication': 'คูณเลข ✖️',
    'division': 'หารเลข ➗',
    'percentage': 'เปอร์เซ็นต์ %',
    'missing-number': 'หาเลขที่หายไป ❓',
    'mixed-operation': 'คำนวณผสม 🧮',
    'speed-math': 'คิดเลขสายฟ้า ⚡',
    'number-pattern': 'อนุกรมตัวเลข 🔢',
    'true-false': 'จริงหรือเท็จ? ⚖️',
    'parentheses': 'โจทย์วงเล็บ ( )',
    'compare-numbers': 'เปรียบเทียบค่า ⚖️',
    'lyrics-completion': 'ทายเนื้อเพลง 🎵',
    'artist-match': 'ทายศิลปิน 🎤',
    'year-release': 'ทายปีที่ปล่อย 📅',
    'album-track': 'อัลบั้มเพลง 💿',
    'quote-guess': 'ทายบทพูดเด็ด 🎬',
    'director-match': 'ทายผู้กำกับ 🎥',
    'oscar-trivia': 'รางวัลออสการ์ 🏆',
    'scene-decode': 'ถอดรหัสฉากดัง 🍿',
    'speed-trivia': 'สปีดควิซ ⚡',
    'reverse-answer': 'คำตอบย้อนศร 🔄',
    'rapid-choice': 'ตัวเลือกสายฟ้า 💨',
    'visual-flash': 'ภาพความเร็วสูง 👁️',
    'reaction-quiz': 'ควิซความไว ⏱️',
    'reverse-memory': 'จำย้อนกลับ 🔄',
    'speed-memory': 'จำด่วนสปีด ⚡',
    'normal-memory': 'จำลำดับภาพ 🧠',
    'romance': 'ความรักโรแมนติก 💖',
    'funny': 'ฮาตลกขำขัน 😂',
    'deep': 'เปิดใจลึกซึ้ง 💭',
    'daily-life': 'ชีวิตประจำวัน ☕',
    'food': 'เรื่องของกิน 🍕',
    'travel': 'ท่องเที่ยวเดินทาง ✈️',
    'future': 'เป้าหมายในอนาคต 🌟',
    'relationship': 'ความสัมพันธ์ 🤝',
    'personality': 'นิสัยตัวตน 🧩',
  };
  return displayMap[variantId] || variantId.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Compatibility helper for existing code calling getNextSessionContent
 */
export function getNextSessionContent(
  gameId: string,
  gameSessionId: string,
  options: DynamicContentOptions = {}
): UniversalQuestion {
  const roundContent = getNextRoundContent({
    gameId,
    roomId: options.roomId,
    gameSessionId,
    sessionSeed: options.seed ? String(options.seed) : undefined,
    round: options.round,
    playerCount: options.playerCount,
    difficulty: options.difficulty,
  });

  const meta = roundContent.metadata;
  const variant = meta?.variant || 'standard';
  const variantName = getVariantDisplayName(variant);

  return normalizeQuestion({
    id: roundContent.contentId,
    text: roundContent.question,
    options: roundContent.options,
    optionA: roundContent.optionA,
    optionB: roundContent.optionB,
    answer: roundContent.answer,
    hint: roundContent.hint,
    explanation: roundContent.explanation,
    variantId: variant,
    variantName,
    category: meta?.category,
    difficulty: meta?.difficulty,
    mode: meta?.contentType ? meta.contentType.toLowerCase() : 'standard',
    timeLimit: meta?.timeLimit,
    metadata: meta,
  });
}

export interface DynamicContentOptions {
  roomId?: string;
  gameSessionId?: string;
  round?: number;
  difficulty?: 'easy' | 'medium' | 'hard';
  playerCount?: number;
  category?: string;
  seed?: string | number;
}

/**
 * Compatibility helper for existing code calling getNextUniqueContent
 */
export function getNextUniqueContent(
  gameId: string,
  options: DynamicContentOptions = {}
): UniversalQuestion {
  const session = getOrCreateGameSession(gameId, options.roomId, options.gameSessionId);
  return getNextSessionContent(gameId, session.gameSessionId, options);
}

/**
 * Resets tracked content IDs for a room session
 */
export function resetSessionContent(roomId: string): void {
  if (activeGameSessions.has(`room_${roomId}`)) {
    activeGameSessions.delete(`room_${roomId}`);
  }
}

/**
 * Gets or initializes tracked used IDs for a room
 */
export function getUsedContentIds(roomId: string): Set<string> {
  const session = activeGameSessions.get(`room_${roomId}`);
  return new Set(session?.usedContentIds || []);
}

/**
 * Retrieves a non-repeating batch of unique contents for an entire game session
 */
export function getUniqueContents(
  gameId: string,
  count: number = 10,
  options: DynamicContentOptions = {}
): UniversalQuestion[] {
  const session = startNewGameSession(gameId, options.roomId, options);
  const result: UniversalQuestion[] = [];

  for (let r = 1; r <= count; r++) {
    const q = getNextSessionContent(gameId, session.gameSessionId, { ...options, round: r });
    result.push(q);
  }

  return result;
}

/**
 * Evaluates content diversity metrics for QA
 */
export function calculateContentDiversity(
  gameId: string,
  sessionCount: number = 10,
  roundsPerSession: number = 5
): { duplicateRate: number; uniqueRound1Rate: number; totalUniqueExpressions: number } {
  const round1Set = new Set<string>();
  const allGeneratedIds = new Set<string>();
  let totalDuplicatesInSessions = 0;

  for (let s = 1; s <= sessionCount; s++) {
    const roomId = `div-room-${gameId}-${s}`;
    const session = startNewGameSession(gameId, roomId);
    const sessionSeen = new Set<string>();

    for (let r = 1; r <= roundsPerSession; r++) {
      const q = getNextRoundContent({
        gameId,
        roomId,
        gameSessionId: session.gameSessionId,
        sessionSeed: session.seed,
        round: r,
      });

      if (r === 1) round1Set.add(q.contentId || q.question);
      if (sessionSeen.has(q.contentId)) totalDuplicatesInSessions++;
      sessionSeen.add(q.contentId);
      allGeneratedIds.add(q.contentId || q.question);
    }
    endGameSession(session.gameSessionId, roomId);
  }

  const totalQuestions = sessionCount * roundsPerSession;
  return {
    duplicateRate: (totalDuplicatesInSessions / totalQuestions) * 100,
    uniqueRound1Rate: (round1Set.size / sessionCount) * 100,
    totalUniqueExpressions: allGeneratedIds.size,
  };
}
