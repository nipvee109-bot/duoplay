const fs = require('fs');

function repl(file, search, replace) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(search, replace);
  fs.writeFileSync(file, content);
}

repl('src/components/ui/Button.tsx', /import React, \{ ButtonHTMLAttributes \} from 'react';/, "import type { ButtonHTMLAttributes } from 'react';");
repl('src/components/ui/Card.tsx', /import React, \{ HTMLAttributes \} from 'react';/, "import type { HTMLAttributes } from 'react';");
repl('src/components/ui/Input.tsx', /import React, \{ InputHTMLAttributes \} from 'react';/, "import type { InputHTMLAttributes } from 'react';");

repl('src/components/game/ScoreBoard.tsx', /import \{ Player \} from '\.\.\/\.\.\/types';/, "import type { Player } from '../../types';");

repl('src/pages/games/TruthOrDare.tsx', /import \{ TruthOrDareItem \} from '\.\.\/\.\.\/games\/questions';/, "import type { TruthOrDareItem } from '../../types';");

repl('src/pages/games/WhoKnowsBetter.tsx', /const nextTarget = Object\.values\(room\.players\)\[room\.currentRound % Object\.keys\(room\.players\)\.length\] as any;\s+nextRound\(toQuestion\(questions\[room\.currentRound\], nextTarget\.name\)\);/, "{ const nextTarget = Object.values(room.players)[room.currentRound % Object.keys(room.players).length] as any; nextRound(toQuestion(questions[room.currentRound], nextTarget.name)); }");
