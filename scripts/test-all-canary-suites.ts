import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const canaryTestFiles = [
  'scripts/forensic-skyfall-dodge-audit.ts',
  'scripts/skyfall-spawn-audit.ts',
  'scripts/skyfall-balance-audit.ts',
  'scripts/forensic-color-collapse.ts',
  'scripts/color-collapse-balance-audit.ts',
  'scripts/forensic-power-grid.ts',
  'scripts/power-grid-balance-audit.ts',
  'scripts/forensic-energy-clash.ts',
  'scripts/energy-clash-balance-audit.ts',
  'scripts/forensic-signal-hunt.ts',
  'scripts/signal-hunt-balance-audit.ts',
  'scripts/forensic-pulse-sync.ts',
  'scripts/pulse-sync-balance-audit.ts',
  'scripts/forensic-memory-grid.ts',
  'scripts/memory-grid-balance-audit.ts',
  'scripts/forensic-signal-sketch.ts',
  'scripts/signal-sketch-balance-audit.ts',
  'scripts/forensic-puzzle-relay-hardening-test.ts',
  'scripts/forensic-bluff-master-hardening-test.ts',
  'scripts/forensic-code-breaker-hardening-test.ts',
  'scripts/forensic-battle-arena-timer-test.ts',
  'scripts/forensic-mini-golf-hardening-test.ts',
  'scripts/forensic-arena3d-real-combat-truth.ts',
  'scripts/test-chaos-rush-interactive.ts',
  'scripts/test-chaos-rush-fun-polish.ts'
];

console.log('=== RUNNING CANARY FORENSIC AUDITS ===\n');

for (const file of canaryTestFiles) {
  if (fs.existsSync(file)) {
    try {
      console.log(`Running ${file}...`);
      const out = execSync(`npx -y tsx ${file}`, { encoding: 'utf-8', stdio: 'pipe' });
      console.log(`  ✅ SUCCESS: ${file}`);
    } catch (err: any) {
      console.error(`  ❌ FAILED: ${file}`);
      console.error(err.stdout || err.message);
    }
  } else {
    console.log(`  ⚠️ Skipped (file not found): ${file}`);
  }
}
