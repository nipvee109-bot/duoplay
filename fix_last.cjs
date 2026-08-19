const fs = require('fs');

let tod = fs.readFileSync('src/pages/games/TruthOrDare.tsx', 'utf8');
tod = tod.replace(/import \{ getTruthOrDareItems, TruthOrDareItem \} from '\.\.\/\.\.\/games\/questions';/, "import { getTruthOrDareItems } from '../../games/questions';\nimport type { TruthOrDareItem } from '../../types';");
fs.writeFileSync('src/pages/games/TruthOrDare.tsx', tod);

let lobby = fs.readFileSync('src/pages/Lobby.tsx', 'utf8');
lobby = lobby.replace(/import type \{ Player \} from '\.\.\/\.\.\/types';/, "import type { Player } from '../types';");
fs.writeFileSync('src/pages/Lobby.tsx', lobby);

function fixGame(file) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/q\.optionA = actorId;/g, "(q as any).optionA = actorId;");
  content = content.replace(/q\.optionA = activePlayerId;/g, "(q as any).optionA = activePlayerId;");
  content = content.replace(/nextRound\(q\);/g, "nextRound(toQuestion(q));");
  fs.writeFileSync(file, content);
}

fixGame('src/pages/games/Charades.tsx');
fixGame('src/pages/games/DrawAndGuess.tsx');
fixGame('src/pages/games/FiveSecond.tsx');

