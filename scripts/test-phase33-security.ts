import fs from 'fs';
import path from 'path';

console.log('================================================================');
console.log('🔒 DUOPLAY PHASE 33: PRODUCTION SECURITY AUDIT & SCANNER 🔒');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// 1. Secrets and Credential Scanning
console.log('--- 1. Scanning Source Files for Exposed Secrets ---');
const srcDir = path.resolve('src');
const secretPatterns = [
  /private_key/i,
  /service_account/i,
  /BEGIN RSA PRIVATE KEY/i,
  /AIza[0-9A-Za-z-_]{35}/, // Firebase API keys inside code files (should only be in env)
  /ghp_[0-9a-zA-Z]{36}/,
  /xox[baprs]-[0-9a-zA-Z]{10,48}/,
];

let exposedSecretsCount = 0;
function scanDirectory(dir: string) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      scanDirectory(fullPath);
    } else if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.js') || file.endsWith('.json')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      // Ignore env files and rules
      if (!file.includes('.env') && !file.includes('rules')) {
        for (const pattern of secretPatterns) {
          if (pattern.test(content)) {
            console.error(`⚠️ Potential secret detected in ${fullPath}: matches ${pattern}`);
            exposedSecretsCount++;
          }
        }
      }
    }
  }
}

scanDirectory(srcDir);
assert(exposedSecretsCount === 0, `Found ${exposedSecretsCount} exposed secret candidates in src/`);
console.log('  ✅ Verified 0 exposed private keys or hardcoded API tokens in src/');

// 2. Firebase Rules Validation
console.log('\n--- 2. Inspecting Firebase Security Rules (database.rules.json) ---');
const rulesPath = path.resolve('database.rules.json');
assert(fs.existsSync(rulesPath), 'database.rules.json must exist');
const rulesJson = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));

assert(rulesJson.rules.rooms !== undefined, 'Rooms rules must be defined');
assert(rulesJson.rules.rooms.$roomId['.validate'] !== undefined, 'Room schema validation must be defined');
assert(rulesJson.rules.reports['.read'] === false, 'Reports table must be write-only (.read: false)');
assert(rulesJson.rules.moderation['.read'] === false, 'Moderation logs table must be write-only (.read: false)');
assert(rulesJson.rules.events['.write'] === false, 'Events table must be read-only for clients (.write: false)');
console.log('  ✅ Verified database.rules.json schema validation and write-only protection for sensitive collections');

// 3. Guest Host Authority Isolation in Code
console.log('\n--- 3. Verifying Host-Only Action Protection ---');
import { safeAdvanceRound } from '../src/games/utils/gameRecoveryUtils';
import type { Room } from '../src/types';

const mockRoom: Room = {
  roomId: 'sec-room-1',
  roomCode: 'SEC01',
  hostId: 'host-1',
  gameType: 'fast-math',
  gameSessionId: 'sess-1',
  gameSessionSeed: 'seed-1',
  players: {
    'host-1': { playerId: 'host-1', name: 'Host', score: 0, ready: true, isHost: true, joinedAt: Date.now() },
    'guest-2': { playerId: 'guest-2', name: 'Attacker Guest', score: 0, ready: true, isHost: false, joinedAt: Date.now() },
  },
  status: 'playing',
  gamePhase: 'answering',
  currentRound: 1,
  maxRounds: 5,
  scores: {},
  currentQuestion: null,
  answers: {},
  submittedPlayers: [],
  revealed: false,
  timer: 30,
  createdAt: Date.now(),
};

let attackExecuted = false;
const attackResult = await safeAdvanceRound({
  room: mockRoom,
  isHost: false, // Guest attempting Host transition
  nextQuestion: { id: 'attack-q', text: 'Hacked' },
  maxRounds: 5,
  nextRoundFn: async () => { attackExecuted = true; },
  finishGameFn: async () => {},
});

assert(attackResult.success === false, 'Guest transition attack must be rejected');
assert(attackExecuted === false, 'Guest must never trigger nextRound execution');
console.log('  ✅ Verified client-level Host Authority rejection of unauthorized Guest calls');

console.log('\n================================================================');
console.log('🎉 ALL PHASE 33 SECURITY AUDIT CHECKS PASSED! 🎉');
console.log('================================================================\n');
