import { GAME_DEFINITIONS } from '../../src/games/gameDefinitions';
import fs from 'fs';
import path from 'path';

console.log('==================================================');
console.log('DUOPLAY PHASE 59.1');
console.log('DRAW GAME DIFFERENTIATION & PRIVACY TEST');
console.log('==================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runDrawDifferentiationAudit() {
  // 1. Separate Components Verification
  const routerPath = path.resolve(process.cwd(), 'src/pages/games/GameRouter.tsx');
  const routerCode = fs.readFileSync(routerPath, 'utf8');

  const drawAndGuessExists = fs.existsSync(path.resolve(process.cwd(), 'src/pages/games/DrawAndGuess.tsx'));
  const sketchAndGuessExists = fs.existsSync(path.resolve(process.cwd(), 'src/pages/games/SketchAndGuess.tsx'));

  console.log(`Component DrawAndGuess.tsx exists: ${drawAndGuessExists ? 'PASS' : 'FAIL'}`);
  console.log(`Component SketchAndGuess.tsx exists: ${sketchAndGuessExists ? 'PASS' : 'FAIL'}`);

  assert(drawAndGuessExists, 'DrawAndGuess.tsx must exist');
  assert(sketchAndGuessExists, 'SketchAndGuess.tsx must exist');

  const distinctRouterMapping = routerCode.includes("'draw-and-guess': <DrawAndGuess />") &&
                                routerCode.includes("'sketch-and-guess': <SketchAndGuess />");
  console.log(`Distinct GameRouter Mapping: ${distinctRouterMapping ? 'PASS' : 'FAIL'}`);
  assert(distinctRouterMapping, 'Both games must be mapped to distinct components in GameRouter.tsx');

  // 2. Inspect Draw & Guess mechanics (Fast Competitive)
  const drawCode = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/games/DrawAndGuess.tsx'), 'utf8');
  const hasLiveChat = drawCode.includes('chatLog') && drawCode.includes('guessInput');
  const hasCanvas = drawCode.includes('canvasRef') && drawCode.includes('getContext');
  console.log(`Draw & Guess Competitive Real-time Guessing: ${hasLiveChat && hasCanvas ? 'PASS' : 'FAIL'}`);
  assert(hasLiveChat && hasCanvas, 'Draw & Guess must have live canvas and guessing chat');

  // 3. Inspect Sketch & Guess mechanics (Telestrations / Telephone Chain)
  const sketchCode = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/games/SketchAndGuess.tsx'), 'utf8');
  const hasChainNodes = sketchCode.includes('chainNodes') && sketchCode.includes('ChainNode');
  const hasAlternatingSteps = sketchCode.includes("currentStep % 2 === 0 ? 'draw' : 'guess'");
  const hasPrivacyProtection = sketchCode.includes('prevNode?.content') && sketchCode.includes('Secret Chain in Progress');
  const hasFinalRevealStoryboard = sketchCode.includes('การแปลงร่างของภาพวาด') && sketchCode.includes('originalPhrase');

  console.log(`Sketch & Guess Telestrations Chain: ${hasChainNodes && hasAlternatingSteps ? 'PASS' : 'FAIL'}`);
  console.log(`Sketch & Guess Privacy Isolation: ${hasPrivacyProtection ? 'PASS' : 'FAIL'}`);
  console.log(`Sketch & Guess Final Reveal Storyboard: ${hasFinalRevealStoryboard ? 'PASS' : 'FAIL'}`);

  assert(hasChainNodes, 'Sketch & Guess must use chain nodes structure');
  assert(hasAlternatingSteps, 'Sketch & Guess must alternate Draw -> Guess -> Draw');
  assert(hasPrivacyProtection, 'Sketch & Guess must protect future chain secrets');
  assert(hasFinalRevealStoryboard, 'Sketch & Guess must provide final transformation storyboard');

  console.log('\n==================================================');
  console.log('Gameplay Differentiation: PASS');
  console.log('Information Privacy: PASS');
  console.log('Final Reveal: PASS');
  console.log('STATUS: PASS');
  console.log('==================================================\n');
}

runDrawDifferentiationAudit().catch((err) => {
  console.error('Differentiation Audit Failed:', err);
  process.exit(1);
});
