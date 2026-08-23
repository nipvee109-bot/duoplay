import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';

console.log('Total in GAME_DEFINITIONS:', GAME_DEFINITIONS.length);
const categories: Record<string, number> = {};
const archetypes: Record<string, number> = {};
const statuses: Record<string, number> = {};

GAME_DEFINITIONS.forEach((g) => {
  categories[g.category] = (categories[g.category] || 0) + 1;
  archetypes[g.archetype] = (archetypes[g.archetype] || 0) + 1;
  const st = g.status || 'PRODUCTION';
  statuses[st] = (statuses[st] || 0) + 1;
});

console.log('Categories:', categories);
console.log('Archetypes:', archetypes);
console.log('Statuses:', statuses);

GAME_DEFINITIONS.forEach((g, idx) => {
  console.log(`${idx + 1}. [${g.id}] name="${g.name}" category="${g.category}" archetype="${g.archetype}" status="${g.status || 'PRODUCTION'}"`);
});
