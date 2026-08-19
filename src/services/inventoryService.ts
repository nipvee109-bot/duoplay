import { analytics } from './analyticsService';
import { sound } from '../utils/sound';
import toast from 'react-hot-toast';

export type CosmeticCategory = 'avatar' | 'frame' | 'name_color' | 'badge' | 'chat_bubble';

export interface EquippedCosmetics {
  avatar?: string;
  frame?: string;
  name_color?: string;
  badge?: string;
  chat_bubble?: string;
}

const INVENTORY_STORAGE_KEY = 'duoplay_player_inventory';
const EQUIPPED_STORAGE_KEY = 'duoplay_player_equipped';

export const inventoryService = {
  getInventory(): string[] {
    try {
      const raw = localStorage.getItem(INVENTORY_STORAGE_KEY);
      return raw ? JSON.parse(raw) : ['avatar_default_cat'];
    } catch {
      return ['avatar_default_cat'];
    }
  },

  hasItem(itemId: string): boolean {
    return this.getInventory().includes(itemId);
  },

  addItem(itemId: string): void {
    const list = this.getInventory();
    if (!list.includes(itemId)) {
      const updated = [...list, itemId];
      try {
        localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
      window.dispatchEvent(new CustomEvent('duoplay_inventory_updated', { detail: updated }));
    }
  },

  getEquipped(): EquippedCosmetics {
    try {
      const raw = localStorage.getItem(EQUIPPED_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  equipItem(category: CosmeticCategory, itemId: string): void {
    if (!this.hasItem(itemId)) {
      toast.error('คุณยังไม่มีไอเทมนี้ในครอบครอง');
      return;
    }

    const current = this.getEquipped();
    const updated = { ...current, [category]: itemId };

    try {
      localStorage.setItem(EQUIPPED_STORAGE_KEY, JSON.stringify(updated));
    } catch {}

    sound.playClick();
    toast.success('สวมใส่ไอเทมเรียบร้อยแล้ว! ✨');
    analytics.track('ITEM_EQUIPPED', { category, itemId });
    window.dispatchEvent(new CustomEvent('duoplay_equipped_updated', { detail: updated }));
  },

  unequipItem(category: CosmeticCategory): void {
    const current = this.getEquipped();
    delete current[category];

    try {
      localStorage.setItem(EQUIPPED_STORAGE_KEY, JSON.stringify(current));
    } catch {}

    toast.success('ถอดไอเทมแล้ว');
    analytics.track('ITEM_UNEQUIPPED', { category });
    window.dispatchEvent(new CustomEvent('duoplay_equipped_updated', { detail: current }));
  },
};
