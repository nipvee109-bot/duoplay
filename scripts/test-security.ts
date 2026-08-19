import fs from 'fs';
import path from 'path';

console.log('🧪 DUOPLAY AUTOMATED SECURITY & FIREBASE RULES QA');
console.log('=================================================');

let passed = 0;
let failed = 0;

try {
  const rulesPath = path.resolve('database.rules.json');
  const content = fs.readFileSync(rulesPath, 'utf8');
  const rules = JSON.parse(content);

  const requiredNodes = [
    'rooms',
    'roomCodes',
    'reactions',
    'challenges',
    'ratings',
    'presence',
    'publicRooms',
    'chats',
    'reports',
  ];

  requiredNodes.forEach((node, idx) => {
    if (rules.rules && rules.rules[node]) {
      console.log(`✓ [${idx + 1}/${requiredNodes.length}] Firebase Node "${node}" rule defined — PASS`);
      passed++;
    } else {
      console.error(`✗ [${idx + 1}/${requiredNodes.length}] Firebase Node "${node}" rule missing — FAIL`);
      failed++;
    }
  });

  // Verify chat length limit rule
  const chatValidate = rules.rules.chats?.$roomId?.$msgId?.['.validate'];
  if (chatValidate && chatValidate.includes('length <= 200')) {
    console.log('✓ Chat anti-spam max length <= 200 rule verified — PASS');
    passed++;
  } else {
    console.error('✗ Chat anti-spam rule missing — FAIL');
    failed++;
  }

  // Verify ratings range clamp rule
  const ratingValidate = rules.rules.ratings?.$gameId?.$playerKey?.['.validate'];
  if (ratingValidate && ratingValidate.includes('val() >= 1') && ratingValidate.includes('val() <= 5')) {
    console.log('✓ Rating clamp between 1 and 5 stars rule verified — PASS');
    passed++;
  } else {
    console.error('✗ Rating clamp rule missing — FAIL');
    failed++;
  }
} catch (err: any) {
  console.error('Failed reading database.rules.json:', err.message);
  failed++;
}

console.log('=================================================');
console.log(`Security Tests: Passed: ${passed} | Failed: ${failed}`);
if (failed > 0) process.exit(1);
process.exit(0);
