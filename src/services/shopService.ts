import { economyService } from './economyService';
import { inventoryService, CosmeticCategory } from './inventoryService';
import { analytics } from './analyticsService';
import { sound } from '../utils/sound';
import toast from 'react-hot-toast';

export interface ShopItem {
  id: string;
  name: string;
  category: CosmeticCategory;
  price: number; // in Coins
  icon: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export const SHOP_CATALOG: ShopItem[] = [
  // ─── Avatars ──────────────────────────────
  {
    id: 'avatar_cyber_bot',
    name: 'ไซเบอร์บอท',
    category: 'avatar',
    price: 100,
    icon: '🤖',
    description: 'หุ่นยนต์ปาร์ตี้แห่งอนาคต',
    rarity: 'rare',
  },
  {
    id: 'avatar_gold_fox',
    name: 'จิ้งจอกทองคำ',
    category: 'avatar',
    price: 250,
    icon: '🦊',
    description: 'จิ้งจอกเจ้าเล่ห์พร้อมแสงทองเปล่งประกาย',
    rarity: 'epic',
  },
  {
    id: 'avatar_mythic_dragon',
    name: 'มังกรในตำนาน',
    category: 'avatar',
    price: 500,
    icon: '🐲',
    description: 'มังกรผู้พิชิตทุกห้องเกม DuoPlay',
    rarity: 'legendary',
  },

  // ─── Avatar Frames ────────────────────────
  {
    id: 'frame_rainbow_glow',
    name: 'กรอบสายรุ้งนีออน',
    category: 'frame',
    price: 150,
    icon: '🌈',
    description: 'เอฟเฟกต์แสงนีออนวิ่งรอบรูปโปรไฟล์',
    rarity: 'rare',
  },
  {
    id: 'frame_blaze_fire',
    name: 'กรอบไฟร้อนแรง',
    category: 'frame',
    price: 200,
    icon: '🔥',
    description: 'เปลวเพลิงลุกโชนรอบอวตาร',
    rarity: 'epic',
  },
  {
    id: 'frame_diamond_sparkle',
    name: 'กรอบเพชรประกาย',
    category: 'frame',
    price: 400,
    icon: '💎',
    description: 'ประกายเพชรระยิบระยับระดับพรีเมียม',
    rarity: 'legendary',
  },

  // ─── Name Colors ──────────────────────────
  {
    id: 'name_color_gold',
    name: 'ชื่อสีทองประกาย',
    category: 'name_color',
    price: 120,
    icon: '✨',
    description: 'เปลี่ยนชื่อของคุณเป็นสีทองโดดเด่นในห้องแชท',
    rarity: 'rare',
  },
  {
    id: 'name_color_pink',
    name: 'ชื่อสีชมพูพาสเทล',
    category: 'name_color',
    price: 120,
    icon: '💖',
    description: 'ชื่อสีชมพูหวานแหววเหมาะกับสายคู่รัก',
    rarity: 'rare',
  },

  // ─── Profile Badges ───────────────────────
  {
    id: 'badge_party_legend',
    name: 'ตรา Party Legend',
    category: 'badge',
    price: 180,
    icon: '👑',
    description: 'ตราสัญลักษณ์ผู้สร้างสีสันในทุกงานปาร์ตี้',
    rarity: 'epic',
  },
  {
    id: 'badge_speed_demon',
    name: 'ตรา Speed Demon',
    category: 'badge',
    price: 180,
    icon: '⚡',
    description: 'ตราสัญลักษณ์แห่งความว่องไวและปฏิกิริยาสายฟ้า',
    rarity: 'epic',
  },
];

export const shopService = {
  getCatalog(): ShopItem[] {
    return SHOP_CATALOG;
  },

  getItemById(id: string): ShopItem | undefined {
    return SHOP_CATALOG.find((item) => item.id === id);
  },

  purchaseItem(itemId: string): boolean {
    const item = this.getItemById(itemId);
    if (!item) {
      toast.error('ไม่พบไอเทมนี้ในร้านค้า');
      return false;
    }

    if (inventoryService.hasItem(itemId)) {
      toast.error('คุณมีไอเทมนี้อยู่แล้ว!');
      return false;
    }

    const res = economyService.spendCoins(item.price, `shop_buy_${item.id}`);
    if (!res.success) return false;

    inventoryService.addItem(itemId);
    sound.playSuccess();
    toast.success(`🎉 ซื้อ "${item.name}" สำเร็จแล้ว!`, { icon: item.icon, duration: 4000 });
    analytics.track('ITEM_PURCHASE', { itemId, price: item.price, category: item.category });

    return true;
  },
};
