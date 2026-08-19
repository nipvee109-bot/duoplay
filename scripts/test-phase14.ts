// Setup global browser polyfills for Node.js test environment
if (typeof globalThis.localStorage === 'undefined') {
  const store: Record<string, string> = {};
  globalThis.localStorage = {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => { store[key] = String(value); },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
    length: 0,
    key: (i: number) => Object.keys(store)[i] || null,
  };
}

if (typeof globalThis.window === 'undefined') {
  globalThis.window = {
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
  } as any;
}

import { economyService } from '../src/services/economyService';
import { shopService, SHOP_CATALOG } from '../src/services/shopService';
import { inventoryService } from '../src/services/inventoryService';
import { eventService } from '../src/services/eventService';
import { moderationService } from '../src/services/moderationService';
import { rateLimitService } from '../src/services/rateLimitService';

console.log('🧪 DUOPLAY AUTOMATED PHASE 14 SCALE & ECONOMY QA SUITE');
console.log('======================================================');

let passed = 0;
let failed = 0;

// Test 1: Economy balance & earn
const initialBalance = economyService.getBalance();
const earnRes = economyService.addCoins(50, 'test_earn');
if (earnRes.success && earnRes.newBalance === initialBalance + 50) {
  console.log('✓ [1/8] Economy Add Coins & Balance calculation — PASS');
  passed++;
} else {
  console.error('✗ [1/8] Economy Add Coins — FAIL');
  failed++;
}

// Test 2: Economy spend & anti-negative check
const spendRes = economyService.spendCoins(30, 'test_spend');
if (spendRes.success && spendRes.newBalance === initialBalance + 20) {
  console.log('✓ [2/8] Economy Spend Coins — PASS');
  passed++;
} else {
  console.error('✗ [2/8] Economy Spend Coins — FAIL');
  failed++;
}

const overspendRes = economyService.spendCoins(999999, 'test_overspend');
if (!overspendRes.success && overspendRes.error) {
  console.log('✓ [3/8] Economy Anti-Negative Balance Protection — PASS');
  passed++;
} else {
  console.error('✗ [3/8] Economy Anti-Negative Balance Protection — FAIL');
  failed++;
}

// Test 4: Shop Catalog & Pricing
if (SHOP_CATALOG.length >= 8 && SHOP_CATALOG.every((i) => i.price > 0 && i.id && i.name)) {
  console.log('✓ [4/8] Shop Catalog schema & non-zero pricing — PASS');
  passed++;
} else {
  console.error('✗ [4/8] Shop Catalog — FAIL');
  failed++;
}

// Test 5: Inventory & Equip
inventoryService.addItem('test_item_badge');
if (inventoryService.hasItem('test_item_badge')) {
  inventoryService.equipItem('badge', 'test_item_badge');
  const equipped = inventoryService.getEquipped();
  if (equipped.badge === 'test_item_badge') {
    console.log('✓ [5/8] Inventory Add & Equip cosmetic items — PASS');
    passed++;
  } else {
    console.error('✗ [5/8] Equip cosmetic item — FAIL');
    failed++;
  }
} else {
  console.error('✗ [5/8] Inventory Add item — FAIL');
  failed++;
}

// Test 6: Live Events & Missions
const events = eventService.getLiveEvents();
if (events.length >= 2 && events.every((e) => e.missions.length > 0 && e.leaderboard.length > 0)) {
  console.log('✓ [6/8] Live Events & Missions schema — PASS');
  passed++;
} else {
  console.error('✗ [6/8] Live Events — FAIL');
  failed++;
}

// Test 7: Moderation Logs
moderationService.applyAction('SpamBot99', 'mute', 'Spamming lobby chat', 15);
const logs = moderationService.getLogs();
if (logs.some((l) => l.targetPlayerName === 'SpamBot99' && l.action === 'mute')) {
  console.log('✓ [7/8] Moderation Action & Audit Logging — PASS');
  passed++;
} else {
  console.error('✗ [7/8] Moderation Audit — FAIL');
  failed++;
}

// Test 8: Rate Limiting
const firstChat = rateLimitService.checkChatLimit('test_user');
const secondChat = rateLimitService.checkChatLimit('test_user'); // Instant spam within 800ms
if (firstChat === true && secondChat === false) {
  console.log('✓ [8/8] Rate Limiting & Anti-Spam throttle — PASS');
  passed++;
} else {
  console.error('✗ [8/8] Rate Limiting — FAIL');
  failed++;
}

console.log('======================================================');
console.log(`Phase 14 Tests: Passed: ${passed} | Failed: ${failed}`);
if (failed > 0) process.exit(1);
process.exit(0);
