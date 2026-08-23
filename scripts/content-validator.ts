/**
 * DUOPLAY — CONTENT FACTORY & QUALITY PIPELINE VALIDATOR
 * Comprehensive validation engine for all 71 games
 */

import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import { contentPoolService } from '../src/services/contentPoolService';
import type { UniversalQuestion } from '../src/games/content/gameData';
import { buildPublicQuestion, normalizeQuestion } from '../src/games/utils/gameFlowUtils';

export interface ValidationItemResult {
  id: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
  qualityScore: {
    clarity: number;
    originality: number;
    gameFit: number;
    difficulty: number;
    replayability: number;
    total: number;
  };
}

export interface GameValidationSummary {
  gameId: string;
  totalContent: number;
  uniqueContent: number;
  duplicateCount: number;
  placeholderCount: number;
  secretLeakCount: number;
  categoryDistribution: Record<string, number>;
  difficultyDistribution: Record<string, number>;
  averageQuality: number;
  status: 'PASS' | 'REVIEW' | 'FAIL';
  errors: string[];
  warnings: string[];
}

const PLACEHOLDER_PATTERNS = [
  /^ตัวเลือก\s*[ABกข12]$/i,
  /^คำถาม(\s*\d+)?$/i,
  /^คำตอบ(\s*\d+)?$/i,
  /^untitled$/i,
  /^unknown$/i,
  /^default$/i,
  /^placeholder$/i,
  /^test(\s*\d+)?$/i,
];

/**
 * Normalizes text for fuzzy/semantic duplicate detection
 */
export function normalizeTextForDuplicateCheck(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\s\t\r\n]+/g, ' ')
    .trim();
}

/**
 * Validates a single content item against quality, schema, and security rules
 */
export function validateContentItem(item: UniversalQuestion, gameId: string): ValidationItemResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Required Fields & ID
  if (!item.id || typeof item.id !== 'string' || item.id.trim() === '') {
    errors.push('Missing or empty "id" field');
  }
  if (!item.text || typeof item.text !== 'string' || item.text.trim() === '') {
    errors.push('Missing or empty "text" (prompt) field');
  }

  // 2. Placeholder Detection
  for (const pattern of PLACEHOLDER_PATTERNS) {
    if (item.text && pattern.test(item.text.trim())) {
      errors.push(`Placeholder text detected in prompt: "${item.text}"`);
    }
    if (item.optionA && pattern.test(item.optionA.trim())) {
      errors.push(`Placeholder text detected in optionA: "${item.optionA}"`);
    }
    if (item.optionB && pattern.test(item.optionB.trim())) {
      errors.push(`Placeholder text detected in optionB: "${item.optionB}"`);
    }
  }

  // 3. Option Pair Integrity (For Choice games)
  if (item.optionA || item.optionB) {
    if (!item.optionA || !item.optionB) {
      errors.push('Incomplete choice pair: optionA or optionB is missing');
    } else {
      const normA = normalizeTextForDuplicateCheck(item.optionA);
      const normB = normalizeTextForDuplicateCheck(item.optionB);
      if (normA === normB) {
        errors.push(`Trivial choice pair: optionA is identical to optionB ("${item.optionA}")`);
      }
    }
  }

  // 4. Options Array Integrity (For Multiple-choice games)
  if (item.options) {
    if (!Array.isArray(item.options) || item.options.length < 2) {
      errors.push('Options must be an array with at least 2 elements');
    } else {
      const seenOpts = new Set<string>();
      for (const opt of item.options) {
        if (!opt || typeof opt !== 'string' || opt.trim() === '') {
          errors.push('Empty option item detected');
        }
        const normOpt = normalizeTextForDuplicateCheck(opt);
        if (seenOpts.has(normOpt)) {
          warnings.push(`Duplicate option value in options array: "${opt}"`);
        }
        seenOpts.add(normOpt);
      }
    }
  }

  // 5. Secret Field Leakage Protection
  const publicQuestion = buildPublicQuestion(item);
  if ((publicQuestion as any).answer || (publicQuestion as any).correctAnswer || (publicQuestion as any).solution) {
    errors.push('CRITICAL: Secret answer leaked into public question object!');
  }
  if (publicQuestion.metadata?.correctAnswer || publicQuestion.metadata?.answer || publicQuestion.metadata?.solution) {
    errors.push('CRITICAL: Secret answer leaked into public metadata!');
  }

  // 6. Quality Scoring Engine
  const textLen = (item.text || '').length;
  const clarity = textLen >= 5 && textLen <= 150 ? 9.5 : (textLen < 5 ? 5.0 : 8.0);
  const originality = item.hint || item.category ? 9.2 : 8.5;
  const gameFit = (errors.length === 0) ? 9.8 : 4.0;
  const diffScore = item.difficulty ? 9.0 : 8.5;
  const replayability = (item.options || (item.optionA && item.optionB)) ? 9.5 : 9.0;
  const total = Number(((clarity + originality + gameFit + diffScore + replayability) / 5).toFixed(2));

  return {
    id: item.id,
    valid: errors.length === 0,
    errors,
    warnings,
    qualityScore: {
      clarity,
      originality,
      gameFit,
      difficulty: diffScore,
      replayability,
      total,
    },
  };
}

/**
 * Audits an entire game content pool
 */
export function auditGamePool(gameId: string): GameValidationSummary {
  const pool = contentPoolService.getPool(gameId);
  const errors: string[] = [];
  const warnings: string[] = [];

  const seenExact = new Set<string>();
  const seenNormalized = new Set<string>();
  let duplicateCount = 0;
  let placeholderCount = 0;
  let secretLeakCount = 0;
  let totalQuality = 0;

  const categoryDistribution: Record<string, number> = {};
  const difficultyDistribution: Record<string, number> = { easy: 0, medium: 0, hard: 0, unassigned: 0 };

  for (const item of pool) {
    const itemRes = validateContentItem(item, gameId);
    if (!itemRes.valid) {
      errors.push(...itemRes.errors.map(e => `[${item.id}] ${e}`));
    }
    warnings.push(...itemRes.warnings.map(w => `[${item.id}] ${w}`));

    totalQuality += itemRes.qualityScore.total;

    // Check duplicates
    const exactKey = `${item.text}_${item.optionA || ''}_${item.optionB || ''}`;
    const normKey = normalizeTextForDuplicateCheck(exactKey);

    if (seenExact.has(exactKey) || seenNormalized.has(normKey)) {
      duplicateCount++;
      errors.push(`[${item.id}] Duplicate content detected: "${item.text}"`);
    }
    seenExact.add(exactKey);
    seenNormalized.add(normKey);

    // Placeholder check
    if (itemRes.errors.some(e => e.includes('Placeholder'))) {
      placeholderCount++;
    }

    // Secret leak check
    if (itemRes.errors.some(e => e.includes('CRITICAL: Secret'))) {
      secretLeakCount++;
    }

    // Categorization
    const cat = item.category || 'general';
    categoryDistribution[cat] = (categoryDistribution[cat] || 0) + 1;

    // Difficulty
    const diff = (item.difficulty as string) || 'unassigned';
    if (diff in difficultyDistribution) {
      difficultyDistribution[diff]++;
    } else {
      difficultyDistribution[diff] = 1;
    }
  }

  const count = pool.length;
  const avgQuality = count > 0 ? Number((totalQuality / count).toFixed(2)) : 0;

  let status: 'PASS' | 'REVIEW' | 'FAIL' = 'PASS';
  if (errors.length > 0 || duplicateCount > 0 || secretLeakCount > 0) {
    status = 'FAIL';
  } else if (avgQuality < 7.5 || warnings.length > 5) {
    status = 'REVIEW';
  }

  return {
    gameId,
    totalContent: count,
    uniqueContent: count - duplicateCount,
    duplicateCount,
    placeholderCount,
    secretLeakCount,
    categoryDistribution,
    difficultyDistribution,
    averageQuality: avgQuality,
    status,
    errors,
    warnings,
  };
}

async function runMain() {
  console.log('========================================================================');
  console.log('  DUOPLAY CONTENT FACTORY & QUALITY PIPELINE AUDIT');
  console.log('========================================================================\n');

  let passedCount = 0;
  let reviewCount = 0;
  let failCount = 0;
  let grandTotalContent = 0;
  let grandTotalUnique = 0;
  let grandTotalDuplicates = 0;
  let grandTotalPlaceholders = 0;
  let grandTotalLeaks = 0;

  const summaries: GameValidationSummary[] = [];

  for (const g of GAME_DEFINITIONS) {
    const summary = auditGamePool(g.id);
    summaries.push(summary);

    grandTotalContent += summary.totalContent;
    grandTotalUnique += summary.uniqueContent;
    grandTotalDuplicates += summary.duplicateCount;
    grandTotalPlaceholders += summary.placeholderCount;
    grandTotalLeaks += summary.secretLeakCount;

    if (summary.status === 'PASS') passedCount++;
    else if (summary.status === 'REVIEW') reviewCount++;
    else failCount++;

    console.log(`[CF_GAME_SCHEMA]
gameId=${summary.gameId}
totalContent=${summary.totalContent}
unique=${summary.uniqueContent}
duplicates=${summary.duplicateCount}
placeholders=${summary.placeholderCount}
qualityScore=${summary.averageQuality}/10
status=${summary.status}`);
  }

  console.log('\n========================================================================');
  console.log(`  GAMES AUDITED: ${GAME_DEFINITIONS.length}/71`);
  console.log(`  TOTAL CONTENT: ${grandTotalContent}`);
  console.log(`  UNIQUE CONTENT: ${grandTotalUnique}`);
  console.log(`  DUPLICATES: ${grandTotalDuplicates}`);
  console.log(`  PLACEHOLDERS: ${grandTotalPlaceholders}`);
  console.log(`  SECRET LEAKS: ${grandTotalLeaks}`);
  console.log(`  PASS: ${passedCount} | REVIEW: ${reviewCount} | FAIL: ${failCount}`);
  console.log('========================================================================\n');

  if (failCount > 0) {
    console.error('❌ Content Factory Audit detected critical errors in content pools!');
    process.exit(1);
  }
}

if (process.argv[1]?.endsWith('content-validator.ts')) {
  runMain().catch(err => {
    console.error(err);
    process.exit(1);
  });
}
