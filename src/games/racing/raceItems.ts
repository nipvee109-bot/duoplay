/**
 * DUOPLAY PHASE 65: TURBO RACE ITEMS & POWER-UPS
 */

import type { RaceItem, RaceItemType } from './raceTypes';

export const RACE_ITEMS: Record<RaceItemType, RaceItem> = {
  turbo: {
    id: 'item-turbo',
    type: 'turbo',
    name: 'Nitro Boost',
    nameTh: 'ไนโตรบูสต์ ⚡',
    emoji: '⚡',
    description: 'เพิ่มความเร็วสูงสุดและอัตราเร่งขึ้น 50% ชั่วคราว (3 วินาที)',
    durationMs: 3000,
  },
  shield: {
    id: 'item-shield',
    type: 'shield',
    name: 'Energy Shield',
    nameTh: 'บาเรียพลังงาน 🛡️',
    emoji: '🛡️',
    description: 'ป้องกันการชนขอบสนามและอุปสรรคทุกชนิด (5 วินาที)',
    durationMs: 5000,
  },
  slow: {
    id: 'item-slow',
    type: 'slow',
    name: 'Oil Slick',
    nameTh: 'คราบน้ำมันลื่น 🌀',
    emoji: '🌀',
    description: 'ปล่อยคราบน้ำมันทำให้คู่แข่งที่เหยียบลดความเร็วลง 50%',
    durationMs: 2500,
  },
  burst: {
    id: 'item-burst',
    type: 'burst',
    name: 'Mega Burst',
    nameTh: 'เมก้าเบิร์สต์ 💨',
    emoji: '💨',
    description: 'พุ่งตัวไปข้างหน้าทันทีพร้อมเติมเกจบูสต์เต็ม 100%',
    durationMs: 1500,
  },
};

const ITEM_TYPES: RaceItemType[] = ['turbo', 'shield', 'slow', 'burst'];

export function getRandomRaceItem(seed?: number): RaceItem {
  const idx = Math.floor(Math.abs(Math.sin(seed ?? Math.random()) * ITEM_TYPES.length)) % ITEM_TYPES.length;
  const type = ITEM_TYPES[idx];
  return RACE_ITEMS[type];
}
