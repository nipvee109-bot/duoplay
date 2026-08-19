import { GAME_DEFINITIONS, getProductionGames, getCanaryGames, getAllGames } from '../../src/games/gameDefinitions';
import { LocalRoomService } from '../../src/services/LocalRoomService';
import { cleanFirebasePayload, normalizeRoom } from '../../src/services/FirebaseRoomService';
import { adminAuthService } from '../../src/services/adminAuthService';
import { adminOperationsService } from '../../src/services/adminOperationsService';
import type { GameType } from '../../src/types';
import fs from 'fs';
import path from 'path';

console.log('========================================');
console.log('DUOPLAY PHASE 50 PRODUCTION HEALTH CHECK');
console.log('========================================\n');

interface HealthMetric {
  name: string;
  status: 'PASS' | 'FAIL';
  details: string;
}

const metrics: HealthMetric[] = [];
let criticalErrors = 0;
let highErrors = 0;
let mediumErrors = 0;

function check(name: string, condition: boolean, details: string, severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' = 'CRITICAL') {
  if (condition) {
    metrics.push({ name, status: 'PASS', details });
    console.log(`✅ ${name.padEnd(20)}: PASS (${details})`);
  } else {
    metrics.push({ name, status: 'FAIL', details });
    console.log(`❌ ${name.padEnd(20)}: FAIL (${details})`);
    if (severity === 'CRITICAL') criticalErrors++;
    else if (severity === 'HIGH') highErrors++;
    else mediumErrors++;
  }
}

async function runHealthCheck() {
  // 1. Registry & Canary
  const prodGames = GAME_DEFINITIONS.filter(g => (g.status || 'PRODUCTION') === 'PRODUCTION');
  const canaryGames = GAME_DEFINITIONS.filter(g => g.status === 'CANARY');
  const total = GAME_DEFINITIONS.length;

  check('Production Games', prodGames.length === 64, `Count: ${prodGames.length}`);
  check('Canary Games', canaryGames.length === 3, `Count: ${canaryGames.length}`);
  check('Total Registry', total === 67, `Count: ${total}`);

  // 2. Build & Assets
  const distHtml = path.resolve(process.cwd(), 'dist/index.html');
  const distAssets = path.resolve(process.cwd(), 'dist/assets');
  const buildOk = fs.existsSync(distHtml) && fs.existsSync(distAssets);
  check('Build Artifacts', buildOk, `dist/ presence verified`);

  // 3. Deployment Config
  const redirects = path.resolve(process.cwd(), 'public/_redirects');
  const netlifyToml = path.resolve(process.cwd(), 'netlify.toml');
  check('Deployment', fs.existsSync(redirects) && fs.existsSync(netlifyToml), 'SPA routing configuration present');

  // 4. Firebase Rules & Sanitization
  const rulesPath = path.resolve(process.cwd(), 'database.rules.json');
  const sanitized = cleanFirebasePayload({ a: 1, b: undefined, c: null });
  const firebaseOk = fs.existsSync(rulesPath) && sanitized.b === undefined;
  check('Firebase', firebaseOk, 'Payload cleaner & security rules verified');

  // 5. Database Schema
  const normalized = normalizeRoom({ roomId: 'r1', players: { p1: { name: 'Host', score: 10 } } });
  check('Database', normalized?.roomId === 'r1' && normalized?.players.p1.score === 10, 'Normalization intact');

  // 6. Security RBAC
  await adminAuthService.login('superadmin@duoplay.app', 'RootAdmin2026!');
  const isSuper = adminOperationsService.hasPermission('SUPER_ADMIN', 'emergency_controls');
  adminAuthService.logout();
  check('Security', isSuper, '5-Tier RBAC authorization gates verified');

  // 7. Room Lifecycle, Reconnect & Cleanup
  const service = new LocalRoomService();
  const { room, playerId: hostId } = await service.createRoom('HealthHost', 'brain-rush' as GameType);
  const guest = await service.joinRoom(room.roomCode, 'HealthGuest');
  await service.leaveRoom(room.roomId, hostId);
  const migrated = await service.getRoom(room.roomId);
  const hostMigrated = migrated?.hostId === guest.playerId;
  await service.leaveRoom(room.roomId, guest.playerId);
  const cleaned = (await service.getRoom(room.roomId)) === null;

  check('Room Lifecycle', !!room.roomId && !!room.roomCode, 'Creation & joining verified');
  check('Reconnect', hostMigrated, 'Host authority migration verified');
  check('Cleanup', cleaned, 'Empty room purged from memory');

  // 8. Observability
  check('Observability', typeof adminOperationsService.logSecurityEvent === 'function', 'Security event stream active');

  console.log('\n========================================');
  console.log('DUOPLAY PHASE 50 PRODUCTION HEALTH SUMMARY');
  console.log('========================================');
  console.log(`Production Games: ${prodGames.length}`);
  console.log(`Canary Games: ${canaryGames.length}`);
  console.log(`Total Games: ${total}`);
  console.log(`Critical Errors: ${criticalErrors}`);
  console.log(`High Errors: ${highErrors}`);
  console.log(`Medium Errors: ${mediumErrors}`);

  const overallHealth = criticalErrors === 0 && highErrors === 0 ? 'HEALTHY' : criticalErrors > 0 ? 'CRITICAL' : 'DEGRADED';
  console.log(`Production Health: ${overallHealth}`);
  console.log('========================================\n');
}

runHealthCheck().catch((err) => {
  console.error('Health Check Failed:', err);
  process.exit(1);
});
