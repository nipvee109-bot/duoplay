/**
 * DUOPLAY PHASE 70: MASTER SECURITY HARDENING TEST RUNNER
 * 
 * Executes all Phase 70 security tests + security regression baselines.
 */

import { execSync } from 'child_process';

const steps = [
  { name: '1. Firebase Security Rules JSON Parser & Schema Audit', cmd: 'npx -y tsx scripts/phase70/test-firebase-security-rules.ts' },
  { name: '2. Room Security & Host Authority Isolation', cmd: 'npx -y tsx scripts/phase70/test-room-security-isolation.ts' },
  { name: '3. Private Data & Social Deduction Secret Role Masking', cmd: 'npx -y tsx scripts/phase70/test-private-data-security.ts' },
  { name: '4. Score Integrity & Anti-Cheat Clamping', cmd: 'npx -y tsx scripts/phase70/test-score-integrity.ts' },
  { name: '5. Baseline Security QA Suite', cmd: 'npx -y tsx scripts/test-security.ts' },
  { name: '6. Production Security & Secrets Scanner (Phase 33)', cmd: 'npx -y tsx scripts/test-phase33-security.ts' },
  { name: '7. RBAC & Security Boundaries (Phase 47)', cmd: 'npx -y tsx scripts/test-phase47-security.ts' },
  { name: '8. Private Data Access Audit (Phase 64)', cmd: 'npx -y tsx scripts/phase64/test-private-data-access.ts' },
  { name: '9. Production TypeScript & Vite Build Check', cmd: 'npm run build' },
];

console.log('================================================================');
console.log('🛡️ DUOPLAY PHASE 70: FIREBASE SECURITY & DATA PROTECTION SUITE 🛡️');
console.log('================================================================\n');

let passed = 0;
let failed = 0;

for (const step of steps) {
  process.stdout.write(`▶ Running: ${step.name} ... `);
  try {
    execSync(step.cmd, { stdio: 'pipe' });
    console.log('✅ PASS');
    passed++;
  } catch (err: any) {
    console.log('❌ FAIL');
    console.error(`\nError in ${step.name}:\n`, err.stdout?.toString() || err.message);
    failed++;
  }
}

console.log('\n================================================================');
console.log(`Phase 70 Security Tests Summary: ${passed}/${steps.length} Passed`);
if (failed === 0) {
  console.log('🎉 ALL PHASE 70 FIREBASE SECURITY CHECKS PASSED! 🎉');
  console.log('================================================================\n');
  process.exit(0);
} else {
  console.error(`💥 ${failed} test(s) failed!`);
  console.log('================================================================\n');
  process.exit(1);
}
