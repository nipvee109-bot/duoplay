import type { UniversalQuestion } from '../games/content/gameData';
import { GAME_CONTENT_MAP } from '../games/content/gameData';
import { EXPANDED_GAME_CONTENT } from '../games/content/expandedGameContent';
import { thaiCultureQuestions } from '../games/questions/thaiCultureQuiz';
import { thaiPopQuestions } from '../games/questions/thaiPopTrivia';
import { movieBuffQuestions } from '../games/questions/movieBuffQuiz';
import { expandedDrawingPrompts } from '../games/questions/expandedDrawAndGuess';
import {
  guessMyAnswerQuestions,
  thisOrThatQuestions,
  wouldYouRatherQuestions,
  truthOrDareItems,
  mostLikelyToQuestions,
  neverHaveIEverStatements,
  whoKnowsBetterQuestions,
  charadesWords,
  drawAndGuessWords,
  fiveSecondChallenges,
  emojiDecodeQuestions,
  telepathyQuestions,
  redFlagQuestions,
  compatibilityQuestions,
} from '../games/questions';
import {
  brainRushPool,
  fastestFingerPool,
  whoIsLyingPool,
  wrongAnswerWinsPool,
  riddleMasterPool,
  oddOneOutPool,
} from '../games/content/priorityGameContent';
import { customGameService } from './customGameService';

export type ContentModelType =
  | 'LARGE_QUESTION_POOL'
  | 'LARGE_WORD_POOL'
  | 'LARGE_PROMPT_POOL'
  | 'PROCEDURAL_CONTENT'
  | 'DRAWING_PROMPT_GAME'
  | 'SOCIAL_PROMPT_GAME'
  | 'COUPLE_PROMPT_GAME'
  | 'REALTIME_ACTION_GAME'
  | 'MEMORY_SEQUENCE_GAME'
  | 'RNG_DICE_GAME';

export interface MatchContentConfig {
  gameId: string;
  roomId: string;
  matchId: string;
  roundCount?: number;
  category?: string;
  difficulty?: string;
  recentIds?: string[];
}

export interface PoolValidationResult {
  gameId: string;
  totalItems: number;
  uniqueCount: number;
  duplicateCount: number;
  nearDuplicateCount: number;
  isValid: boolean;
  errors: string[];
}

/**
 * Deterministic PRNG using Murmur-inspired 32-bit hash
 */
export function hashSeed(seedStr: string): number {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return (h >>> 0);
}

/**
 * Deterministic Fisher-Yates shuffle using seeded random
 */
export function deterministicShuffle<T>(array: T[], seedStr: string): T[] {
  const arr = [...array];
  let seed = hashSeed(seedStr);
  
  const lcg = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(lcg() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export class ContentPoolService {
  private static instance: ContentPoolService;
  private recentHistoryMap: Map<string, string[]> = new Map(); // roomId:gameId -> used IDs
  private matchCache: Map<string, UniversalQuestion[]> = new Map(); // roomId:matchId -> match questions
  private readonly MAX_RECENT_HISTORY = 50;

  private constructor() {}

  public static getInstance(): ContentPoolService {
    if (!ContentPoolService.instance) {
      ContentPoolService.instance = new ContentPoolService();
    }
    return ContentPoolService.instance;
  }

  /**
   * Classify game into content model
   */
  public getContentModel(gameId: string): ContentModelType {
    if (['thai-culture-quiz', 'thai-pop-trivia', 'movie-buff-quiz', 'who-knows-better'].includes(gameId)) {
      return 'LARGE_QUESTION_POOL';
    }
    if (['draw-and-guess', 'sketch-and-guess'].includes(gameId)) {
      return 'DRAWING_PROMPT_GAME';
    }
    if (['charades', 'word-chain', 'reverse-words', 'pun-championship', 'rhyme-battle', 'riddle-master', 'taboo-challenge'].includes(gameId)) {
      return 'LARGE_WORD_POOL';
    }
    if (['this-or-that', 'would-you-rather', 'red-flag-green-flag', 'hot-takes', 'unpopular-opinion'].includes(gameId)) {
      return 'LARGE_PROMPT_POOL';
    }
    if (['most-likely-to', 'never-have-i-ever', 'friendship-roast', 'embarrassing-moments', 'truth-or-dare', 'confession-booth', 'celebrity-match', 'superpower-trade', 'zombie-survival', 'werewolf', 'two-truths-one-lie', 'who-is-lying', 'secret-agent', 'five-second', 'emoji-decode', 'category-battle', 'wrong-answer-wins'].includes(gameId)) {
      return 'SOCIAL_PROMPT_GAME';
    }
    if (['guess-my-answer', 'telepathy', 'compatibility-quiz', 'first-impression', 'couple-memory-lane', 'secret-admiration', 'future-plans', 'apology-style', 'food-compatibility', 'vacation-match'].includes(gameId)) {
      return 'COUPLE_PROMPT_GAME';
    }
    if (['reaction-duel', 'target-rush', 'beat-tap', 'who-is-faster', 'fastest-finger', 'color-clash', 'fast-math', 'reaction-duel-pro', 'fast-typing', 'brain-rush', 'odd-one-out', 'sound-match'].includes(gameId)) {
      return 'REALTIME_ACTION_GAME';
    }
    if (['dice-duel', 'spin-picker', 'russian-roulette-party', 'higher-or-lower', 'guess-the-number', 'rock-paper-scissors-duel'].includes(gameId)) {
      return 'RNG_DICE_GAME';
    }
    if (['memory-match'].includes(gameId)) {
      return 'MEMORY_SEQUENCE_GAME';
    }
    return 'PROCEDURAL_CONTENT';
  }

  /**
   * Get entire base pool for any game
   */
  public getPool(gameId: string): UniversalQuestion[] {
    // 1. Custom Games
    if (gameId.startsWith('custom-')) {
      const custom = customGameService.getGame(gameId);
      if (custom && custom.questions && custom.questions.length > 0) {
        return custom.questions.map((q, idx) => ({
          id: q.id || `cq-${idx}`,
          text: q.text,
          optionA: q.optionA,
          optionB: q.optionB,
          hint: q.hint,
        }));
      }
    }

    // 2. High-Capacity Master Pools
    if (gameId === 'brain-rush') {
      return brainRushPool;
    }
    if (gameId === 'fastest-finger') {
      return fastestFingerPool;
    }
    if (gameId === 'who-is-lying') {
      return whoIsLyingPool;
    }
    if (gameId === 'wrong-answer-wins') {
      return wrongAnswerWinsPool;
    }
    if (gameId === 'riddle-master') {
      return riddleMasterPool;
    }
    if (gameId === 'odd-one-out') {
      return oddOneOutPool;
    }
    if (gameId === 'thai-culture-quiz') {
      return thaiCultureQuestions.map((q) => ({
        id: q.id,
        text: q.question,
        options: q.options,
        answer: q.correctAnswer,
        category: q.category,
        difficulty: q.difficulty,
        hint: q.hint,
      }));
    }
    if (gameId === 'thai-pop-trivia') {
      return thaiPopQuestions.map((q) => ({
        id: q.id,
        text: q.question,
        options: q.options,
        answer: q.correctAnswer,
        category: q.category,
        difficulty: q.difficulty,
        hint: q.hint,
      }));
    }
    if (gameId === 'movie-buff-quiz') {
      return movieBuffQuestions.map((q) => ({
        id: q.id,
        text: q.question,
        options: q.options,
        answer: q.correctAnswer,
        category: q.category,
        difficulty: q.difficulty,
        hint: q.hint,
      }));
    }
    if (gameId === 'draw-and-guess' || gameId === 'sketch-and-guess') {
      return expandedDrawingPrompts.map((p) => ({
        id: p.id,
        text: `วาดภาพ: "${p.word}"`,
        hint: p.hint,
        category: p.category,
        difficulty: p.difficulty,
        metadata: { word: p.word },
      }));
    }

    // 3. Question Bank Files
    if (gameId === 'guess-my-answer') {
      return guessMyAnswerQuestions.map((q) => ({ id: q.id, text: q.text, category: q.category }));
    }
    if (gameId === 'this-or-that') {
      return thisOrThatQuestions.map((q) => ({ id: q.id, text: `${q.optionA} vs ${q.optionB}`, optionA: q.optionA, optionB: q.optionB, category: q.category }));
    }
    if (gameId === 'wouldYouRather' || gameId === 'would-you-rather') {
      return wouldYouRatherQuestions.map((q) => ({ id: q.id, text: `${q.optionA} หรือ ${q.optionB}?`, optionA: q.optionA, optionB: q.optionB, category: q.category }));
    }
    if (gameId === 'truth-or-dare') {
      return truthOrDareItems.map((q) => ({ id: q.id, text: `[${q.type.toUpperCase()}] ${q.text}`, hint: `ความยาก: ${q.difficulty}`, category: q.category, difficulty: q.difficulty }));
    }
    if (gameId === 'most-likely-to') {
      return mostLikelyToQuestions.map((q) => ({ id: q.id, text: q.text, category: q.category }));
    }
    if (gameId === 'never-have-i-ever') {
      return neverHaveIEverStatements.map((q) => ({ id: q.id, text: q.text, category: q.category }));
    }
    if (gameId === 'who-knows-better') {
      return whoKnowsBetterQuestions.map((q) => ({ id: q.id, text: q.template, category: q.category }));
    }
    if (gameId === 'charades') {
      return charadesWords.map((q) => ({ id: q.id, text: `คำว่า "${q.word}"`, hint: `หมวดหมู่: ${q.category}`, category: q.category, difficulty: q.difficulty }));
    }
    if (gameId === 'five-second') {
      return fiveSecondChallenges.map((q) => ({ id: q.id, text: `${q.prompt} ${q.count} อย่าง ใน 5 วินาที!`, category: q.category }));
    }
    if (gameId === 'emoji-decode') {
      return emojiDecodeQuestions.map((q) => ({ id: q.id, text: `ถอดรหัสอิโมจิ: ${q.emojis}`, answer: q.answer, options: q.options }));
    }
    if (gameId === 'telepathy') {
      return telepathyQuestions.map((q) => ({ id: q.id, text: q.topic, hint: q.example }));
    }
    if (gameId === 'red-flag-green-flag') {
      return redFlagQuestions.map((q) => ({ id: q.id, text: q.situation, optionA: '🟢 Green Flag', optionB: '🚩 Red Flag', hint: q.context }));
    }
    if (gameId === 'compatibility-quiz') {
      return compatibilityQuestions.map((q) => ({ id: q.id, text: q.question, optionA: q.optionA, optionB: q.optionB, hint: q.trait }));
    }

    // 4. Expanded & Map-based game contents
    const expanded = EXPANDED_GAME_CONTENT[gameId];
    if (expanded && expanded.length > 0) {
      return expanded;
    }

    const mapped = GAME_CONTENT_MAP[gameId];
    if (mapped && mapped.length > 0) {
      return mapped;
    }

    // 5. Fallback Procedural Pool (50 items generated dynamically)
    const procedural: UniversalQuestion[] = [];
    for (let i = 1; i <= 50; i++) {
      procedural.push({
        id: `${gameId}-proc-${i}`,
        text: `ภารกิจและคำถามท้าทาย ข้อที่ ${i} สำหรับเกม ${gameId}`,
        hint: 'ตอบตามความคิดหรือความรู้สึกของคุณ',
      });
    }
    return procedural;
  }

  public getPoolSize(gameId: string): number {
    return this.getPool(gameId).length;
  }

  /**
   * Create match-level deterministic content selection
   */
  public createMatchContent(config: MatchContentConfig): UniversalQuestion[] {
    const {
      gameId,
      roomId,
      matchId,
      roundCount = 10,
      category,
      difficulty,
    } = config;

    const matchCacheKey = `${roomId}:${matchId}`;
    if (this.matchCache.has(matchCacheKey)) {
      return this.matchCache.get(matchCacheKey)!;
    }

    const pool = this.getPool(gameId);
    if (pool.length === 0) return [];

    const roomKey = `${roomId}:${gameId}`;
    let recentIds = this.recentHistoryMap.get(roomKey) || [];

    // Filter by category or difficulty if requested
    let filtered = pool;
    if (category && category !== 'all') {
      filtered = filtered.filter((item) => item.category === category);
      if (filtered.length === 0) filtered = pool; // fallback
    }
    if (difficulty && difficulty !== 'all') {
      const diffFiltered = filtered.filter((item) => item.difficulty === difficulty);
      if (diffFiltered.length > 0) filtered = diffFiltered;
    }

    // Available items (excluding recent history)
    let available = filtered.filter((item) => !recentIds.includes(item.id));

    // Graceful Pool Exhaustion: If available is less than required rounds, recycle history
    if (available.length < roundCount) {
      recentIds = [];
      this.recentHistoryMap.set(roomKey, []);
      available = [...filtered];
    }

    // Deterministic shuffle using composite seed: roomId + matchId + gameId
    const compositeSeed = `${roomId}_${matchId}_${gameId}`;
    const shuffled = deterministicShuffle(available, compositeSeed);

    // Select exact round count
    const selected = shuffled.slice(0, roundCount);

    // Record selected IDs into bounded recent history
    const newlyUsedIds = selected.map((s) => s.id);
    const updatedHistory = [...recentIds, ...newlyUsedIds].slice(-this.MAX_RECENT_HISTORY);
    this.recentHistoryMap.set(roomKey, updatedHistory);

    // Deterministically shuffle multiple-choice options for each question
    const matchQuestions = selected.map((q, roundIdx) => {
      const questionSeed = `${compositeSeed}_r${roundIdx}`;
      let shuffledOptions = q.options;
      if (q.options && q.options.length > 0) {
        shuffledOptions = deterministicShuffle(q.options, `${questionSeed}_opts`);
      }

      return {
        ...q,
        options: shuffledOptions,
        metadata: {
          ...q.metadata,
          roundIndex: roundIdx + 1,
          matchId,
          matchSeed: compositeSeed,
        },
      };
    });

    this.matchCache.set(matchCacheKey, matchQuestions);
    return matchQuestions;
  }

  /**
   * Reset recent history for a room session
   */
  public resetRoomHistory(roomId: string, gameId?: string): void {
    if (gameId) {
      this.recentHistoryMap.delete(`${roomId}:${gameId}`);
    } else {
      for (const key of this.recentHistoryMap.keys()) {
        if (key.startsWith(`${roomId}:`)) {
          this.recentHistoryMap.delete(key);
        }
      }
    }
  }

  /**
   * Validate pool quality & duplicates
   */
  public validatePool(gameId: string): PoolValidationResult {
    const pool = this.getPool(gameId);
    const idSet = new Set<string>();
    const textSet = new Set<string>();
    const errors: string[] = [];

    let duplicateCount = 0;
    let nearDuplicateCount = 0;

    for (const item of pool) {
      if (!item.id || item.id.trim() === '') {
        errors.push(`Empty ID found in ${gameId}`);
      }
      if (idSet.has(item.id)) {
        duplicateCount++;
        errors.push(`Duplicate ID: ${item.id} in ${gameId}`);
      } else {
        idSet.add(item.id);
      }

      // Check text
      const normalizedText = (item.text || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (normalizedText === '') {
        errors.push(`Empty question text in ID: ${item.id}`);
      }
      if (textSet.has(normalizedText)) {
        nearDuplicateCount++;
      } else {
        textSet.add(normalizedText);
      }

      // If options present, check for duplicate options
      if (item.options && item.options.length > 0) {
        const optSet = new Set(item.options);
        if (optSet.size !== item.options.length) {
          errors.push(`Duplicate answer options in ID: ${item.id}`);
        }
      }
    }

    return {
      gameId,
      totalItems: pool.length,
      uniqueCount: idSet.size,
      duplicateCount,
      nearDuplicateCount,
      isValid: errors.length === 0,
      errors,
    };
  }
}

export const contentPoolService = ContentPoolService.getInstance();
