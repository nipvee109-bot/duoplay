/**
 * DUOPLAY — CONTENT FACTORY REPORT GENERATOR
 * Aggregates statistics, category balance, difficulty distributions, and pool sizes across all 71 games
 */

import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import { auditGamePool } from './content-validator';

async function generateReport() {
  console.log('========================================================================');
  console.log('  DUOPLAY CONTENT FACTORY DETAILED REPORT (71 GAMES)');
  console.log('========================================================================\n');

  let totalContent = 0;
  let totalUnique = 0;
  let totalDuplicates = 0;
  let totalQualitySum = 0;

  const smallPools: { gameId: string; count: number }[] = [];
  const imbalancedCategories: string[] = [];
  const imbalancedDifficulties: string[] = [];

  for (const g of GAME_DEFINITIONS) {
    const s = auditGamePool(g.id);
    totalContent += s.totalContent;
    totalUnique += s.uniqueContent;
    totalDuplicates += s.duplicateCount;
    totalQualitySum += s.averageQuality;

    if (s.totalContent < 20) {
      smallPools.push({ gameId: g.id, count: s.totalContent });
    }

    const catKeys = Object.keys(s.categoryDistribution);
    if (catKeys.length <= 1 && s.totalContent > 20) {
      imbalancedCategories.push(g.id);
    }

    console.log(`[CF_REGISTRY]
gameId=${s.gameId}
contentCount=${s.totalContent}
unique=${s.uniqueContent}
duplicates=${s.duplicateCount}
categories=[${catKeys.join(', ')}]
quality=${s.averageQuality}
status=${s.status}`);
  }

  const avgQuality = Number((totalQualitySum / GAME_DEFINITIONS.length).toFixed(2));

  console.log('\n=== SUMMARY METRICS ===');
  console.log(`Total Games: ${GAME_DEFINITIONS.length}`);
  console.log(`Total Content Items: ${totalContent}`);
  console.log(`Total Unique Items: ${totalUnique}`);
  console.log(`Total Duplicates: ${totalDuplicates}`);
  console.log(`Average Quality Score: ${avgQuality}/10`);
  console.log(`Small Pools (< 20 items): ${smallPools.length}`);
  if (smallPools.length > 0) {
    console.log(`Smallest Pools: ${smallPools.map(p => `${p.gameId} (${p.count})`).join(', ')}`);
  }
}

generateReport().catch(err => {
  console.error(err);
  process.exit(1);
});
