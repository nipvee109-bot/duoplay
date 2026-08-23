// ─── Core Game Types ──────────────────────────────────────────────────────────

export type GameType =
  | 'guess-my-answer'
  | 'this-or-that'
  | 'would-you-rather'
  | 'truth-or-dare'
  | 'most-likely-to'
  | 'two-truths-one-lie'
  | 'who-knows-better'
  | 'never-have-i-ever'
  | 'charades'
  | 'draw-and-guess'
  | 'five-second'
  | 'spin-picker'
  | 'reaction-duel'
  | 'word-chain'
  | 'emoji-decode'
  | 'telepathy'
  | 'red-flag-green-flag'
  | 'compatibility-quiz'
  | 'werewolf'
  | 'first-impression'
  | 'couple-memory-lane'
  | 'secret-admiration'
  | 'future-plans'
  | 'apology-style'
  | 'food-compatibility'
  | 'vacation-match'
  | 'confession-booth'
  | 'embarrassing-moments'
  | 'friendship-roast'
  | 'hot-takes'
  | 'celebrity-match'
  | 'superpower-trade'
  | 'zombie-survival'
  | 'thai-pop-trivia'
  | 'movie-buff-quiz'
  | 'thai-culture-quiz'
  | 'reverse-words'
  | 'secret-agent'
  | 'pun-championship'
  | 'rhyme-battle'
  | 'riddle-master'
  | 'taboo-challenge'
  | 'fast-math'
  | 'color-clash'
  | 'higher-or-lower'
  | 'rock-paper-scissors-duel'
  | 'fast-typing'
  | 'odd-one-out'
  | 'sound-match'
  | 'dice-duel'
  | 'russian-roulette-party'
  | 'unpopular-opinion'
  | 'fastest-finger'
  | 'guess-the-number'
  | 'category-battle'
  | 'memory-match'
  | 'who-is-faster'
  | 'brain-rush'
  | 'who-is-lying'
  | 'beat-tap'
  | 'sketch-and-guess'
  | 'reaction-duel-pro'
  | 'wrong-answer-wins'
  | 'target-rush'
  | 'puzzle-relay'
  | 'bluff-master-2'
  | 'code-breaker'
  | 'turbo-race'
  | 'battle-arena'
  | 'mini-golf'
  | 'linked'
  | 'chaos-rush'
  | 'the-haunting'
  | (string & {});

export type RoomStatus = 'waiting' | 'playing' | 'finished';
export type GamePhase = 'waiting' | 'starting' | 'playing' | 'answering' | 'revealing' | 'finished';
export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected';

export interface RoomSession {
  roomId: string;
  roomCode: string;
  playerId: string;
  playerName: string;
  joinedAt: number;
}

// ─── Player ───────────────────────────────────────────────────────────────────

export interface Player {
  playerId: string;
  name: string;
  score: number;
  ready: boolean;
  isHost: boolean;
  joinedAt: number;
}

// ─── Game Night State ─────────────────────────────────────────────────────────

export interface GameNightState {
  enabled: boolean;
  totalGames: number;
  currentIndex: number;
  games: GameType[];
  cumulativeScores: Record<string, number>;
  gameScores?: Record<number, Record<string, number>>;
  completedGames: GameType[];
  isFinished: boolean;
  startedAt: number;
}

// ─── Room ─────────────────────────────────────────────────────────────────────

export interface Room {
  roomId: string;
  roomCode: string;
  hostId: string;
  gameType: GameType;
  players: Record<string, Player>;
  status: RoomStatus;
  gamePhase: GamePhase;
  currentRound: number;
  maxRounds: number;
  scores: Record<string, number>;
  currentQuestion: Question | null;
  answers: Record<string, string>;
  submittedPlayers: string[];
  revealed: boolean;
  timer: number;
  createdAt: number;
  gameNight?: GameNightState | null;
  gameSessionId?: string;
  gameSessionSeed?: string;
  usedContentIds?: string[];
  previousSessionSummary?: PreviousSessionSummary | null;
  scoreMode?: 'per_game' | 'party_total';
  partyScores?: Record<string, number>;
  gameHistory?: GameHistoryRecord[];
  revealedAnswer?: string;
  gameSpecificState?: Record<string, any>;
}

export interface GameHistoryRecord {
  gameId: string;
  gameName: string;
  winnerId: string;
  winnerName: string;
  scores: Record<string, number>;
  completedAt: number;
}

export interface PreviousSessionSummary {
  gameId: string;
  gameSessionId?: string;
  firstContentId?: string;
  usedContentIds?: string[];
  endedAt?: number;
}

// ─── Question (generic, used in Room.currentQuestion) ─────────────────────────

export interface Question {
  id: string;
  text: string;
  category?: string;
  optionA?: string;
  optionB?: string;
  options?: string[];
  hint?: string;
  explanation?: string;
  answer?: string;
  revealedAnswer?: string;
  variantId?: string;
  variantName?: string;
  difficulty?: 'easy' | 'medium' | 'hard' | 'normal';
  mode?: string;
  timeLimit?: number;
  startedAt?: number;
  endsAt?: number;
  metadata?: Record<string, any>;
}

// ─── Game Definition ──────────────────────────────────────────────────────────

export interface GameDefinition {
  id: GameType;
  name: string;
  description: string;
  icon: string;
  category: 'couple' | 'friends' | 'group';
  minPlayers: number;
  maxPlayers: number;
  tags: string[];
}

// ─── Game-Specific Question Types ────────────────────────────────────────────

export interface ThisOrThatQuestion {
  id: string;
  optionA: string;
  optionB: string;
  emojiA?: string;
  emojiB?: string;
  category: 'couple' | 'friends' | 'random';
}

export interface WouldYouRatherQuestion {
  id: string;
  optionA: string;
  optionB: string;
  category: 'couple' | 'friends' | 'funny' | 'deep';
}

export interface TruthOrDareItem {
  id: string;
  type: 'truth' | 'dare';
  text: string;
  category: 'cute' | 'funny' | 'deep' | 'challenge';
  difficulty: 'easy' | 'normal' | 'hard';
}

export interface MostLikelyToQuestion {
  id: string;
  text: string;
  category: 'funny' | 'friends' | 'random';
}

export interface NeverHaveIEverStatement {
  id: string;
  text: string;
  category: 'funny' | 'couple' | 'friends' | 'random';
}

export interface WhoKnowsBetterQuestion {
  id: string;
  template: string;
  category: 'couple' | 'friends';
}

export interface CharadesWord {
  id: string;
  word: string;
  category: 'animals' | 'food' | 'actions' | 'movies' | 'places' | 'things';
  difficulty: 'easy' | 'normal' | 'hard';
}

export interface DrawAndGuessWord {
  id: string;
  word: string;
  hint?: string;
  difficulty: 'easy' | 'normal' | 'hard';
}

export interface FiveSecondChallenge {
  id: string;
  prompt: string;
  count: number;
  category: 'general' | 'funny' | 'knowledge';
}

export interface EmojiDecodeQuestion {
  id: string;
  emojis: string;
  answer: string;
  hint: string;
  category: 'movies' | 'songs' | 'idioms' | 'food';
  options: string[];
}

export interface TelepathyQuestion {
  id: string;
  topic: string;
  example: string;
  category: 'couple' | 'friends' | 'popculture' | 'food';
}

export interface RedFlagQuestion {
  id: string;
  situation: string;
  context: 'dating' | 'friendship' | 'lifestyle' | 'social';
}

export interface CompatibilityQuestion {
  id: string;
  question: string;
  optionA: string;
  optionB: string;
  trait: string;
}
