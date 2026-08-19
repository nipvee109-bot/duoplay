import { adminAuthService } from './adminAuthService';
import { AdminRole } from './adminOperationsService';

export type AdminStatus = 'ACTIVE' | 'SUSPENDED' | 'REVOKED' | 'PENDING';

export interface AdminAccount {
  uid: string;
  email: string;
  name: string;
  role: AdminRole;
  status: AdminStatus;
  createdAt: number;
  lastAccess: number;
  lastRoleChange?: number;
}

const ADMINS_STORAGE_KEY = 'duoplay_admin_accounts';

const DEFAULT_ADMINS: AdminAccount[] = [
  {
    uid: 'super_admin_01',
    email: 'superadmin@duoplay.app',
    name: 'Root Super Admin',
    role: 'SUPER_ADMIN',
    status: 'ACTIVE',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 30,
    lastAccess: Date.now(),
  },
  {
    uid: 'admin_ops_02',
    email: 'ops@duoplay.app',
    name: 'Ops Manager',
    role: 'ADMIN',
    status: 'ACTIVE',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 10,
    lastAccess: Date.now() - 1000 * 60 * 30,
  },
  {
    uid: 'moderator_03',
    email: 'mod@duoplay.app',
    name: 'Community Moderator',
    role: 'MODERATOR',
    status: 'ACTIVE',
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 5,
    lastAccess: Date.now() - 1000 * 60 * 120,
  },
];

let inMemoryAdmins: AdminAccount[] = [...DEFAULT_ADMINS];

export const adminManagementService = {
  getAdmins(): AdminAccount[] {
    if (typeof localStorage === 'undefined') return inMemoryAdmins;
    try {
      const raw = localStorage.getItem(ADMINS_STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(ADMINS_STORAGE_KEY, JSON.stringify(DEFAULT_ADMINS));
        return DEFAULT_ADMINS;
      }
      return JSON.parse(raw);
    } catch {
      return inMemoryAdmins;
    }
  },

  createAdmin(email: string, name: string, role: AdminRole, reason: string): AdminAccount {
    const session = adminAuthService.getSession();
    if (!session || (session.role.toUpperCase() !== 'SUPER_ADMIN' && session.role !== 'super_admin')) {
      throw new Error('UNAUTHORIZED: Only SUPER_ADMIN can create new admin accounts');
    }

    const newAdmin: AdminAccount = {
      uid: `admin_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      email,
      name,
      role,
      status: 'ACTIVE',
      createdAt: Date.now(),
      lastAccess: Date.now(),
    };

    const current = this.getAdmins();
    const updated = [newAdmin, ...current];
    this.saveAdmins(updated);

    adminAuthService.logAudit('ADMIN_CREATE', newAdmin.uid, `Created admin ${email} with role ${role}. Reason: ${reason}`);
    return newAdmin;
  },

  updateRole(targetUid: string, newRole: AdminRole, reason: string): boolean {
    const session = adminAuthService.getSession();
    if (!session || (session.role.toUpperCase() !== 'SUPER_ADMIN' && session.role !== 'super_admin')) {
      throw new Error('UNAUTHORIZED: Only SUPER_ADMIN can modify admin roles');
    }

    // Self-escalation check
    if (session.uid === targetUid && session.role.toUpperCase() !== 'SUPER_ADMIN' && newRole === 'SUPER_ADMIN') {
      throw new Error('SECURITY_ERROR: Self-escalation to SUPER_ADMIN is forbidden');
    }

    const admins = this.getAdmins();
    const target = admins.find(a => a.uid === targetUid);
    if (!target) return false;

    // Last Super Admin protection
    if (target.role === 'SUPER_ADMIN' && newRole !== 'SUPER_ADMIN') {
      const superAdminCount = admins.filter(a => a.role === 'SUPER_ADMIN' && a.status === 'ACTIVE').length;
      if (superAdminCount <= 1) {
        throw new Error('SECURITY_ERROR: Cannot demote the last active SUPER_ADMIN');
      }
    }

    const previousRole = target.role;
    target.role = newRole;
    target.lastRoleChange = Date.now();
    this.saveAdmins(admins);

    adminAuthService.logAudit('ADMIN_ROLE_CHANGE', targetUid, `Role changed from ${previousRole} to ${newRole}. Reason: ${reason}`);
    return true;
  },

  suspendAdmin(targetUid: string, reason: string): boolean {
    const session = adminAuthService.getSession();
    if (!session || (session.role.toUpperCase() !== 'SUPER_ADMIN' && session.role !== 'super_admin')) {
      throw new Error('UNAUTHORIZED: Only SUPER_ADMIN can suspend admin accounts');
    }

    const admins = this.getAdmins();
    const target = admins.find(a => a.uid === targetUid);
    if (!target) return false;

    // Last Super Admin protection
    if (target.role === 'SUPER_ADMIN') {
      const activeSuperAdmins = admins.filter(a => a.role === 'SUPER_ADMIN' && a.status === 'ACTIVE').length;
      if (activeSuperAdmins <= 1) {
        throw new Error('SECURITY_ERROR: Cannot suspend the last active SUPER_ADMIN');
      }
    }

    target.status = 'SUSPENDED';
    this.saveAdmins(admins);
    adminAuthService.logAudit('ADMIN_SUSPEND', targetUid, `Suspended admin. Reason: ${reason}`);
    return true;
  },

  revokeAdmin(targetUid: string, reason: string): boolean {
    const session = adminAuthService.getSession();
    if (!session || (session.role.toUpperCase() !== 'SUPER_ADMIN' && session.role !== 'super_admin')) {
      throw new Error('UNAUTHORIZED: Only SUPER_ADMIN can revoke admin accounts');
    }

    const admins = this.getAdmins();
    const target = admins.find(a => a.uid === targetUid);
    if (!target) return false;

    if (target.role === 'SUPER_ADMIN') {
      const activeSuperAdmins = admins.filter(a => a.role === 'SUPER_ADMIN' && a.status === 'ACTIVE').length;
      if (activeSuperAdmins <= 1) {
        throw new Error('SECURITY_ERROR: Cannot revoke the last active SUPER_ADMIN');
      }
    }

    target.status = 'REVOKED';
    this.saveAdmins(admins);
    adminAuthService.logAudit('ADMIN_REVOKE', targetUid, `Revoked admin access. Reason: ${reason}`);
    return true;
  },

  restoreAdmin(targetUid: string, reason: string): boolean {
    const session = adminAuthService.getSession();
    if (!session || (session.role.toUpperCase() !== 'SUPER_ADMIN' && session.role !== 'super_admin')) {
      throw new Error('UNAUTHORIZED: Only SUPER_ADMIN can restore admin accounts');
    }

    const admins = this.getAdmins();
    const target = admins.find(a => a.uid === targetUid);
    if (!target) return false;

    target.status = 'ACTIVE';
    this.saveAdmins(admins);
    adminAuthService.logAudit('ADMIN_RESTORE', targetUid, `Restored admin access. Reason: ${reason}`);
    return true;
  },

  saveAdmins(admins: AdminAccount[]): void {
    inMemoryAdmins = admins;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(ADMINS_STORAGE_KEY, JSON.stringify(admins));
      } catch {}
    }
  },
};
