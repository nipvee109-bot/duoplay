const fs = require('fs');
const path = require('path');

function processFile(filePath) {
  const fullPath = path.join('src', filePath);
  if (!fs.existsSync(fullPath)) return;
  let content = fs.readFileSync(fullPath, 'utf8');
  
  // Add Player import if not present
  if (!content.includes('Player')) {
    if (filePath.startsWith('pages/games')) {
      content = "import type { Player } from '../../types';\n" + content;
    } else {
      content = "import type { Player } from '../types';\n" + content;
    }
  }

  content = content.replace(/Object\.values\(room\.players\)/g, '(Object.values(room.players) as Player[])');
  // Also check room?.players
  content = content.replace(/Object\.values\(room\?\.players \|\| \{\}\)/g, '(Object.values(room?.players || {}) as Player[])');
  
  fs.writeFileSync(fullPath, content);
}

processFile('pages/Lobby.tsx');
processFile('pages/games/NeverHaveIEver.tsx');
processFile('pages/games/SpinPicker.tsx');
processFile('pages/games/TwoTruthsOneLie.tsx');
processFile('pages/games/TruthOrDare.tsx');

