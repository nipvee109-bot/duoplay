const fs = require('fs');

function addToQuestion(file) {
  let content = fs.readFileSync(file, 'utf8');
  if (!content.includes('function toQuestion')) {
    const toQ = `
function toQuestion(q: any): any {
  return {
    id: q.id,
    text: q.word || q.prompt || 'Question',
    category: q.category,
    optionA: q.optionA
  };
}
`;
    content = content.replace(/export function \w+\(\) \{/, match => match + toQ);
  }
  
  // Fix the other errors too
  // src/pages/games/DrawAndGuess.tsx(54,7): error TS2339: Property 'optionA' does not exist
  // It's line 54 because my fix_last.cjs only fixed q.optionA = actorId, but DrawAndGuess might use activePlayerId
  content = content.replace(/q\.optionA =/g, "(q as any).optionA =");
  
  fs.writeFileSync(file, content);
}

addToQuestion('src/pages/games/Charades.tsx');
addToQuestion('src/pages/games/DrawAndGuess.tsx');
addToQuestion('src/pages/games/FiveSecond.tsx');

// TruthOrDare error
// src/pages/games/TruthOrDare.tsx(63,20): error TS2345: Argument of type 'TruthOrDareItem | { type: "truth" | "dare"; text: string; category: string; difficulty: string; }' is not assignable to parameter of type 'SetStateAction<TruthOrDareItem | null>'.
// Property 'id' is missing
let tod = fs.readFileSync('src/pages/games/TruthOrDare.tsx', 'utf8');
tod = tod.replace(/setCustomItem\(\{ type, text: customText, category: 'custom', difficulty: 'normal' \}\);/, "setCustomItem({ id: 'custom-'+Date.now(), type, text: customText, category: 'custom', difficulty: 'normal' });");
fs.writeFileSync('src/pages/games/TruthOrDare.tsx', tod);
