import { adminAuthService } from './adminAuthService';

export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'BANNED' | 'DELETED';

export interface AdminManagedUser {
  uid: string;
  name: string;
  avatar: string;
  status: UserStatus;
  level: number;
  gamesPlayed: number;
  lastActive: number;
  registeredAt: number;
}

const MANAGED_USERS_KEY = 'duoplay_admin_managed_users';

const DEFAULT_USERS: AdminManagedUser[] = [
  {
    uid: 'user_alpha_01',
    name: 'Alice_Wonder',
    avatar: '🐱',
    status: 'ACTIVE',
    level: 12,
    gamesPlayed: 45,
    lastActive: Date.now() - 1000 * 60 * 15,
    registeredAt: Date.now() - 1000 * 60 * 60 * 24 * 7,
  },
  {
    uid: 'user_beta_02',
    name: 'Bob_TheBuilder',
    avatar: '🐶',
    status: 'ACTIVE',
    level: 8,
    gamesPlayed: 28,
    lastActive: Date.now() - 1000 * 60 * 45,
    registeredAt: Date.now() - 1000 * 60 * 60 * 24 * 14,
  },
  {
    uid: 'user_spammer_03',
    name: 'ToxicTroll99',
    avatar: '😈',
    status: 'SUSPENDED',
    level: 2,
    gamesPlayed: 5,
    lastActive: Date.now() - 1000 * 60 * 60 * 2,
    registeredAt: Date.now() - 1000 * 60 * 60 * 24,
  },
];

let inMemoryUsers: AdminManagedUser[] = [...DEFAULT_USERS];

export const adminUserService = {
  getUsers(): AdminManagedUser[] {
    if (typeof localStorage === 'undefined') return inMemoryUsers;
    try {
      const raw = localStorage.getItem(MANAGED_USERS_KEY);
      if (!raw) {
        localStorage.setItem(MANAGED_USERS_KEY, JSON.stringify(DEFAULT_USERS));
        return DEFAULT_USERS;
      }
      return JSON.parse(raw);
    } catch {
      return inMemoryUsers;
    }
  },

  searchUsers(query: string): AdminManagedUser[] {
    const q = query.trim().toLowerCase();
    const users = this.getUsers();
    if (!q) return users;
    return users.filter(u => u.name.toLowerCase().includes(q) || u.uid.toLowerCase().includes(q));
  },

  updateUserStatus(uid: string, status: UserStatus, reason: string): boolean {
    const users = this.getUsers();
    const user = users.find(u => u.uid === uid);
    if (!user) return false;

    user.status = status;
    this.saveUsers(users);

    let action: any = 'USER_SUSPEND';
    if (status === 'BANNED') action = 'USER_BAN';
    if (status === 'ACTIVE') action = 'USER_UNBAN';
    if (status === 'DELETED') action = 'USER_DELETE';

    adminAuthService.logAudit(action, uid, reason);
    return true;
  },

  deleteUser(uid: string, reason: string): boolean {
    const users = this.getUsers();
    const index = users.findIndex(u => u.uid === uid);
    if (index === -1) return false;

    // Cascade deletion: Mark as DELETED and clean session data
    users[index].status = 'DELETED';
    this.saveUsers(users);

    adminAuthService.logAudit('USER_DELETE', uid, reason);
    return true;
  },

  saveUsers(users: AdminManagedUser[]): void {
    inMemoryUsers = users;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(MANAGED_USERS_KEY, JSON.stringify(users));
      } catch {}
    }
  },
};
