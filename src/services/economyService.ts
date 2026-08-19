import { profileService } from './profileService';
import { analytics } from './analyticsService';
import { sound } from '../utils/sound';
import toast from 'react-hot-toast';

export interface CoinTransaction {
  transactionId: string;
  playerId: string;
  amount: number; // positive for earned, negative for spent
  type: 'earn' | 'spend' | 'reward' | 'refund';
  source: string;
  timestamp: number;
  balanceAfter: number;
}

const COIN_STORAGE_KEY = 'duoplay_player_coins';
const TX_STORAGE_KEY = 'duoplay_coin_transactions';

const memoryStore: Record<string, string> = {};

function safeGetStorage(key: string): string | null {
  if (typeof localStorage !== 'undefined') {
    try {
      return localStorage.getItem(key);
    } catch {}
  }
  return memoryStore[key] || null;
}

function safeSetStorage(key: string, value: string): void {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, value);
      return;
    } catch {}
  }
  memoryStore[key] = value;
}

export const economyService = {
  getBalance(): number {
    try {
      const raw = safeGetStorage(COIN_STORAGE_KEY);
      if (raw === null) {
        // Initial welcome gift
        const initial = 150;
        this.setBalance(initial);
        return initial;
      }
      const val = parseInt(raw, 10);
      return isNaN(val) ? 0 : Math.max(0, val);
    } catch {
      return 150;
    }
  },

  setBalance(amount: number): void {
    const clamped = Math.max(0, Math.floor(amount));
    try {
      safeSetStorage(COIN_STORAGE_KEY, String(clamped));
    } catch {}
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_coins_updated', { detail: { balance: clamped } }));
    }
  },

  getTransactions(): CoinTransaction[] {
    try {
      const raw = safeGetStorage(TX_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  addCoins(amount: number, source = 'game_reward'): { success: boolean; newBalance: number } {
    const clamped = Math.max(1, Math.min(1000, Math.floor(amount))); // Anti-cheat clamp
    const currentBalance = this.getBalance();
    const newBalance = currentBalance + clamped;

    this.setBalance(newBalance);

    const profile = profileService.getProfile();
    const tx: CoinTransaction = {
      transactionId: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      playerId: profile.name || 'player',
      amount: clamped,
      type: 'earn',
      source,
      timestamp: Date.now(),
      balanceAfter: newBalance,
    };

    try {
      const txs = this.getTransactions();
      safeSetStorage(TX_STORAGE_KEY, JSON.stringify([tx, ...txs].slice(0, 50)));
    } catch {}

    sound.playSuccess();
    analytics.track('COINS_EARNED', { amount: clamped, source, balance: newBalance });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_coins_earned', { detail: { amount: clamped, source, newBalance } }));
    }

    return { success: true, newBalance };
  },

  spendCoins(amount: number, reason = 'shop_purchase'): { success: boolean; newBalance: number; error?: string } {
    const cost = Math.max(1, Math.floor(amount));
    const currentBalance = this.getBalance();

    if (currentBalance < cost) {
      toast.error(`เหรียญไม่พอ! คุณมี ${currentBalance} Coins (ต้องการ ${cost} Coins) 🪙`);
      analytics.track('COIN_TRANSACTION_FAILED', { amount: cost, reason: 'insufficient_funds' });
      return { success: false, newBalance: currentBalance, error: 'เหรียญไม่เพียงพอ' };
    }

    const newBalance = currentBalance - cost;
    this.setBalance(newBalance);

    const profile = profileService.getProfile();
    const tx: CoinTransaction = {
      transactionId: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      playerId: profile.name || 'player',
      amount: -cost,
      type: 'spend',
      source: reason,
      timestamp: Date.now(),
      balanceAfter: newBalance,
    };

    try {
      const txs = this.getTransactions();
      safeSetStorage(TX_STORAGE_KEY, JSON.stringify([tx, ...txs].slice(0, 50)));
    } catch {}

    analytics.track('COINS_SPENT', { amount: cost, reason, balance: newBalance });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_coins_spent', { detail: { amount: cost, reason, newBalance } }));
    }

    return { success: true, newBalance };
  },
};
