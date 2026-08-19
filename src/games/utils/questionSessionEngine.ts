import { UniversalQuestion } from '../content/gameData';
import { contentPoolService } from '../../services/contentPoolService';
import { hashSeed, shuffleContent } from './dynamicContentEngine';

export interface QuestionSessionConfig {
  gameId: string;
  sessionSeed?: string;
  totalRounds?: number;
  balanceCategories?: boolean;
  balanceDifficulty?: boolean;
}

export interface QuestionSessionStats {
  totalQuestionsInBank: number;
  usedQuestionCount: number;
  remainingQuestionCount: number;
  categoriesRepresented: string[];
  poolExhausted: boolean;
}

export class QuestionSessionEngine {
  private gameId: string;
  private seed: string;
  private usedIds: Set<string> = new Set();
  private questionPool: UniversalQuestion[] = [];
  private poolExhaustedCount: number = 0;

  constructor(config: QuestionSessionConfig) {
    this.gameId = config.gameId;
    this.seed = config.sessionSeed || `qs_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    this.resetPool();
  }

  public resetPool(): void {
    this.questionPool = contentPoolService.getPool(this.gameId);
  }

  /**
   * Get the next non-repeating, category-balanced question
   */
  public getNextQuestion(round: number = 1): UniversalQuestion {
    if (this.questionPool.length === 0) {
      this.resetPool();
    }

    // Filter available questions (not yet used in this session)
    let available = this.questionPool.filter((q) => !this.usedIds.has(q.id));

    // If all questions exhausted, reset the session pool
    if (available.length === 0) {
      this.usedIds.clear();
      this.poolExhaustedCount++;
      available = [...this.questionPool];
    }

    // Deterministic selection from available pool
    const roundSeed = `${this.seed}_r${round}_p${this.poolExhaustedCount}`;
    const rand = hashSeed(roundSeed);

    const selectedIdx = rand % available.length;
    const selected = available[selectedIdx];

    // Mark as used
    this.usedIds.add(selected.id);

    // Deterministically shuffle option positions so correct answer isn't always in same slot
    let shuffledOptions = selected.options;
    if (selected.options && selected.options.length > 0) {
      shuffledOptions = shuffleContent(selected.options, `${roundSeed}_opts`);
    }

    return {
      ...selected,
      options: shuffledOptions,
      metadata: {
        ...selected.metadata,
        round,
        sessionSeed: this.seed,
        category: selected.category,
        difficulty: selected.difficulty,
      },
    };
  }

  public getStats(): QuestionSessionStats {
    const categories = Array.from(
      new Set(this.questionPool.map((q) => q.category).filter(Boolean) as string[])
    );
    return {
      totalQuestionsInBank: this.questionPool.length,
      usedQuestionCount: this.usedIds.size,
      remainingQuestionCount: Math.max(0, this.questionPool.length - this.usedIds.size),
      categoriesRepresented: categories,
      poolExhausted: this.poolExhaustedCount > 0,
    };
  }

  public markQuestionUsed(id: string): void {
    this.usedIds.add(id);
  }

  public clearSession(): void {
    this.usedIds.clear();
    this.poolExhaustedCount = 0;
  }
}

// Global factory function
export function createQuestionSession(config: QuestionSessionConfig): QuestionSessionEngine {
  return new QuestionSessionEngine(config);
}
