// DuoPlay Party System Service
// Enables groups of friends to form a party, queue together, and enter rooms seamlessly

import { profileService } from './profileService';
import { analytics } from './analyticsService';
import { sound } from '../utils/sound';
import toast from 'react-hot-toast';

export interface PartyMember {
  playerId: string;
  name: string;
  avatar: string;
  level: number;
  isOwner: boolean;
  joinedAt: number;
}

export interface Party {
  partyId: string;
  partyCode: string;
  ownerId: string;
  ownerName: string;
  members: Record<string, PartyMember>;
  status: 'forming' | 'in_room' | 'closed';
  currentRoomId?: string;
  createdAt: number;
}

const PARTY_STORAGE_KEY = 'duoplay_active_party';
let memoryParty: Party | null = null;

function generatePartyCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = 'P-';
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export const partyService = {
  getCurrentParty(): Party | null {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(PARTY_STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
      }
    } catch {}
    return memoryParty;
  },

  createParty(): Party {
    const profile = profileService.getProfile();
    const playerId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const partyId = `pty_${Date.now()}`;
    const partyCode = generatePartyCode();

    const owner: PartyMember = {
      playerId,
      name: profile.name || 'หัวหน้าปาร์ตี้',
      avatar: profile.avatar || '👑',
      level: profile.level || 1,
      isOwner: true,
      joinedAt: Date.now(),
    };

    const party: Party = {
      partyId,
      partyCode,
      ownerId: playerId,
      ownerName: owner.name,
      members: { [playerId]: owner },
      status: 'forming',
      createdAt: Date.now(),
    };

    this.saveParty(party);
    sound.playSuccess();
    toast.success(`🎉 สร้างปาร์ตี้สำเร็จ! รหัสปาร์ตี้: ${partyCode}`);
    analytics.track('PARTY_CREATED' as any, { partyId, partyCode });
    return party;
  },

  joinParty(partyCode: string): Party | null {
    const cleanCode = partyCode.trim().toUpperCase();
    const current = this.getCurrentParty();

    const profile = profileService.getProfile();
    const playerId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    const member: PartyMember = {
      playerId,
      name: profile.name || 'สมาชิกปาร์ตี้',
      avatar: profile.avatar || '🎮',
      level: profile.level || 1,
      isOwner: false,
      joinedAt: Date.now(),
    };

    // In local / single-client simulation, join current or create representation
    const targetParty = current || {
      partyId: `pty_${Date.now()}`,
      partyCode: cleanCode,
      ownerId: 'host_player',
      ownerName: 'หัวหน้าปาร์ตี้',
      members: {},
      status: 'forming' as const,
      createdAt: Date.now(),
    };

    targetParty.members[playerId] = member;
    this.saveParty(targetParty);
    sound.playClick();
    toast.success(`🎮 เข้าร่วมปาร์ตี้ ${cleanCode} เรียบร้อยแล้ว!`);
    analytics.track('PARTY_JOINED' as any, { partyCode: cleanCode });
    return targetParty;
  },

  leaveParty(): void {
    const party = this.getCurrentParty();
    if (party) {
      this.saveParty(null);
      sound.playClick();
      toast.success('ออกจากปาร์ตี้แล้ว');
      analytics.track('PARTY_LEFT' as any, { partyId: party.partyId });
    }
  },

  kickMember(targetPlayerId: string): boolean {
    const party = this.getCurrentParty();
    if (!party) return false;

    if (party.members[targetPlayerId] && !party.members[targetPlayerId].isOwner) {
      delete party.members[targetPlayerId];
      this.saveParty(party);
      toast.success('นำผู้เล่นออกจากปาร์ตี้แล้ว');
      return true;
    }
    return false;
  },

  transferOwnership(newOwnerId: string): boolean {
    const party = this.getCurrentParty();
    if (!party || !party.members[newOwnerId]) return false;

    const oldOwnerId = party.ownerId;
    if (party.members[oldOwnerId]) {
      party.members[oldOwnerId].isOwner = false;
    }
    party.members[newOwnerId].isOwner = true;
    party.ownerId = newOwnerId;
    party.ownerName = party.members[newOwnerId].name;

    this.saveParty(party);
    toast.success(`โอนสิทธิ์หัวหน้าปาร์ตี้ให้ ${party.ownerName} แล้ว 👑`);
    return true;
  },

  saveParty(party: Party | null): void {
    memoryParty = party;
    try {
      if (typeof localStorage !== 'undefined') {
        if (party) {
          localStorage.setItem(PARTY_STORAGE_KEY, JSON.stringify(party));
        } else {
          localStorage.removeItem(PARTY_STORAGE_KEY);
        }
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('duoplay_party_updated', { detail: party }));
      }
    } catch {}
  },
};
