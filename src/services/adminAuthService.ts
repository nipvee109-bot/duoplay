export interface AdminSession {
  uid: string;
  email: string;
  role: 'super_admin' | 'moderator';
  token: string;
  authenticatedAt: number;
}

export interface AdminAuditLog {
  id: string;
  adminUid: string;
  action:
    | 'USER_SUSPEND'
    | 'USER_BAN'
    | 'USER_UNBAN'
    | 'USER_DELETE'
    | 'REPORT_RESOLVE'
    | 'ROOM_FORCE_CLOSE'
    | 'SYSTEM_CONFIG'
    | 'ADMIN_CREATE'
    | 'ADMIN_ROLE_CHANGE'
    | 'ADMIN_SUSPEND'
    | 'ADMIN_REVOKE'
    | 'ADMIN_RESTORE';
  targetUid: string;
  reason: string;
  timestamp: number;
}

const ADMIN_SESSION_KEY = 'duoplay_admin_session';
const ADMIN_AUDIT_KEY = 'duoplay_admin_audit_logs';

let inMemoryAuditLogs: AdminAuditLog[] = [];
let inMemorySession: AdminSession | null = null;

export const adminAuthService = {
  async login(email: string, pass: string): Promise<AdminSession> {
    // In production, this verifies via Firebase Auth ID Token Custom Claims
    // Validating credentials format
    if (!email || !pass || pass.length < 6) {
      throw new Error('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    }

    const session: AdminSession = {
      uid: `admin_${Math.random().toString(36).substring(2, 9)}`,
      email,
      role: 'super_admin',
      token: `token_${Date.now()}`,
      authenticatedAt: Date.now(),
    };

    inMemorySession = session;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
    }
    return session;
  },

  logout(): void {
    inMemorySession = null;
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(ADMIN_SESSION_KEY);
    }
  },

  getSession(): AdminSession | null {
    if (typeof localStorage === 'undefined') return inMemorySession;
    try {
      const raw = localStorage.getItem(ADMIN_SESSION_KEY);
      return raw ? JSON.parse(raw) : inMemorySession;
    } catch {
      return inMemorySession;
    }
  },

  isAdmin(): boolean {
    const session = this.getSession();
    return session !== null && (session.role === 'super_admin' || session.role === 'moderator');
  },

  logAudit(action: AdminAuditLog['action'], targetUid: string, reason: string): AdminAuditLog {
    const session = this.getSession();
    const log: AdminAuditLog = {
      id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      adminUid: session?.uid || 'system_admin',
      action,
      targetUid,
      reason,
      timestamp: Date.now(),
    };

    inMemoryAuditLogs.unshift(log);
    if (typeof localStorage !== 'undefined') {
      try {
        const stored = this.getAuditLogs();
        localStorage.setItem(ADMIN_AUDIT_KEY, JSON.stringify([log, ...stored].slice(0, 100)));
      } catch {}
    }
    return log;
  },

  getAuditLogs(): AdminAuditLog[] {
    if (typeof localStorage === 'undefined') return inMemoryAuditLogs;
    try {
      const raw = localStorage.getItem(ADMIN_AUDIT_KEY);
      return raw ? JSON.parse(raw) : inMemoryAuditLogs;
    } catch {
      return inMemoryAuditLogs;
    }
  },
};
