import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';

console.log('=== DUOPLAY GAME INVENTORY & CLASSIFICATION ===\n');

const groupA: any[] = []; // Real-time / Movement / Physics
const groupB: any[] = []; // Turn-based
const groupC: any[] = []; // Quiz / Trivia
const groupD: any[] = []; // Drawing / Canvas
const groupE: any[] = []; // Party / Reaction
const groupF: any[] = []; // Other

const realtimeIds = ['3d-mini-arena', 'battle-arena', 'turbo-race', 'mini-golf', 'target-rush', 'beat-tap'];
const drawingIds = ['draw-and-guess', 'sketch-and-guess'];
const reactionIds = ['reaction-duel', 'reaction-duel-pro', 'who-is-faster', 'fastest-finger'];

GAME_DEFINITIONS.forEach((g) => {
  if (realtimeIds.includes(g.id)) {
    groupA.push(g);
  } else if (drawingIds.includes(g.id)) {
    groupD.push(g);
  } else if (reactionIds.includes(g.id)) {
    groupE.push(g);
  } else if (g.archetype === 'quiz' || g.archetype === 'speed' || ['fast-math', 'color-clash', 'speed-quiz', 'brain-rush', 'riddle-master', 'odd-one-out', 'emoji-decode', 'wrong-answer-wins'].includes(g.id)) {
    groupC.push(g);
  } else if (['werewolf', 'bluff-master-2', 'code-breaker', 'puzzle-relay', 'who-is-lying', 'rock-paper-scissors-duel', 'dice-duel', 'higher-or-lower', 'spin-picker', 'five-second', 'charades', 'word-chain', 'memory-match'].includes(g.id)) {
    groupB.push(g);
  } else if (g.category === 'couple' || g.archetype === 'prompt-reveal' || g.archetype === 'choice' || g.archetype === 'voting') {
    groupE.push(g);
  } else {
    groupF.push(g);
  }
});

console.log(`Total Games: ${GAME_DEFINITIONS.length}`);
const prodCount = GAME_DEFINITIONS.filter((g) => (g.status || 'PRODUCTION') === 'PRODUCTION').length;
const canaryCount = GAME_DEFINITIONS.filter((g) => g.status === 'CANARY').length;
console.log(`Production Games: ${prodCount}`);
console.log(`Canary Games: ${canaryCount}`);

console.log('\n--- GROUP A: Real-time / Movement / Physics (' + groupA.length + ') ---');
groupA.forEach((g) => console.log(`- ${g.id} (${g.name}) [${g.status || 'PRODUCTION'}]`));

console.log('\n--- GROUP B: Turn-based (' + groupB.length + ') ---');
groupB.forEach((g) => console.log(`- ${g.id} (${g.name}) [${g.status || 'PRODUCTION'}]`));

console.log('\n--- GROUP C: Quiz (' + groupC.length + ') ---');
groupC.forEach((g) => console.log(`- ${g.id} (${g.name}) [${g.status || 'PRODUCTION'}]`));

console.log('\n--- GROUP D: Drawing / Canvas (' + groupD.length + ') ---');
groupD.forEach((g) => console.log(`- ${g.id} (${g.name}) [${g.status || 'PRODUCTION'}]`));

console.log('\n--- GROUP E: Party / Reaction (' + groupE.length + ') ---');
groupE.forEach((g) => console.log(`- ${g.id} (${g.name}) [${g.status || 'PRODUCTION'}]`));

console.log('\n--- GROUP F: Other (' + groupF.length + ') ---');
groupF.forEach((g) => console.log(`- ${g.id} (${g.name}) [${g.status || 'PRODUCTION'}]`));
