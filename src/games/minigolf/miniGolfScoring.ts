/**
 * DUOPLAY MINI GOLF — SCORING & SCORECARD ENGINE
 * Phase 74: Cross-Platform Physics + Precision Gameplay
 */

import { GOLF_BALANCE } from './miniGolfBalance';
import { GOLF_HOLES, getGolfHole } from './miniGolfCourses';
import type {
  GolfHoleScoreResult,
  GolfLeaderboardEntry,
  GolfPlayer,
} from './miniGolfTypes';

export function getGolfScoreLabel(strokes: number, par: number): GolfHoleScoreResult['label'] {
  if (strokes === 1) return 'Hole in One';
  const diff = strokes - par;
  if (diff <= -3) return 'Albatross';
  if (diff === -2) return 'Eagle';
  if (diff === -1) return 'Birdie';
  if (diff === 0) return 'Par';
  if (diff === 1) return 'Bogey';
  if (diff === 2) return 'Double Bogey';
  if (diff === 3) return 'Triple Bogey';
  return 'Over Par';
}

export function calculateHoleResult(holeNumber: number, strokes: number): GolfHoleScoreResult {
  const hole = getGolfHole(holeNumber);
  const label = getGolfScoreLabel(strokes, hole.par);
  return {
    holeNumber,
    par: hole.par,
    strokes,
    label,
    diff: strokes - hole.par,
  };
}

export function calculatePlayerTotalParDiff(
  scorecard: Record<number, number>
): { totalStrokes: number; totalParDiff: number; totalCoursePar: number } {
  let totalStrokes = 0;
  let totalParDiff = 0;
  let totalCoursePar = 0;

  for (let h = 1; h <= GOLF_BALANCE.TOTAL_HOLES; h++) {
    const hole = getGolfHole(h);
    const strokes = scorecard[h];
    if (strokes !== undefined) {
      totalStrokes += strokes;
      totalParDiff += strokes - hole.par;
      totalCoursePar += hole.par;
    }
  }

  return { totalStrokes, totalParDiff, totalCoursePar };
}

export function formatParDiff(diff: number): string {
  if (diff === 0) return 'E'; // Even par
  if (diff > 0) return `+${diff}`;
  return `${diff}`;
}

export function computeLeaderboard(
  players: Record<string, GolfPlayer>
): GolfLeaderboardEntry[] {
  const entries: GolfLeaderboardEntry[] = Object.values(players).map((p) => {
    const { totalStrokes, totalParDiff } = calculatePlayerTotalParDiff(p.holeScorecard);
    const holesCompleted = Object.keys(p.holeScorecard).length;

    return {
      playerId: p.playerId,
      playerName: p.playerName,
      color: p.color,
      totalStrokes,
      totalParDiff,
      holesCompleted,
      rank: 1,
      scorecard: { ...p.holeScorecard },
    };
  });

  // Sort: Lower total strokes first. If strokes equal, more holes completed first.
  entries.sort((a, b) => {
    if (a.holesCompleted !== b.holesCompleted) {
      return b.holesCompleted - a.holesCompleted; // More completed is ranked first
    }
    if (a.totalStrokes !== b.totalStrokes) {
      return a.totalStrokes - b.totalStrokes; // Lower strokes is better
    }
    return a.playerName.localeCompare(b.playerName);
  });

  // Assign ranks
  let currentRank = 1;
  for (let i = 0; i < entries.length; i++) {
    if (
      i > 0 &&
      entries[i].totalStrokes === entries[i - 1].totalStrokes &&
      entries[i].holesCompleted === entries[i - 1].holesCompleted
    ) {
      entries[i].rank = entries[i - 1].rank;
    } else {
      entries[i].rank = currentRank;
    }
    currentRank++;
  }

  return entries;
}

/**
 * Returns room scores dictionary for DuoPlay integration (Points awarded for podium finish)
 * In DuoPlay roomStore, positive points are added to party scores:
 * 1st place: 100 pts, 2nd: 75 pts, 3rd: 50 pts, 4th+: 25 pts
 */
export function calculateDuoPlayRoomScores(
  leaderboard: GolfLeaderboardEntry[]
): Record<string, number> {
  const pointsMap: Record<number, number> = {
    1: 100,
    2: 75,
    3: 50,
    4: 35,
    5: 25,
    6: 20,
    7: 15,
    8: 10,
  };

  const scores: Record<string, number> = {};
  leaderboard.forEach((entry) => {
    scores[entry.playerId] = pointsMap[entry.rank] || 10;
  });
  return scores;
}
