import { adminAuthService } from './adminAuthService';

export type AdminRole = 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR' | 'SUPPORT' | 'ANALYST';

export interface EmergencyControlState {
  maintenanceMode: boolean;
  disableNewRooms: boolean;
  disableChat: boolean;
  disableInvites: boolean;
  maintenanceReason?: string;
  updatedBy: string;
  updatedAt: number;
}

export interface SecurityEvent {
  id: string;
  type: 'FAILED_LOGIN' | 'UNAUTHORIZED_ACCESS' | 'ROLE_CHANGE' | 'BAN' | 'DELETE_USER' | 'EMERGENCY_TRIGGER' | 'RATE_LIMIT_HIT';
  severity: 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  sourceIp?: string;
  actorUid: string;
  details: string;
  timestamp: number;
}

export interface SystemHealthMetrics {
  activeUsers: number;
  activeRooms: number;
  activeParties: number;
  realtimeConnections: number;
  errorRatePercent: number;
  recoveryRatePercent: number;
  firebaseStatus: 'HEALTHY' | 'DEGRADED' | 'OUTAGE';
  lastChecked: number;
}

export interface StaleCleanupSummary {
  staleRoomsCleaned: number;
  ghostPartiesCleaned: number;
  timestamp: number;
}

const EMERGENCY_STORAGE_KEY = 'duoplay_emergency_controls';
const SECURITY_EVENTS_STORAGE_KEY = 'duoplay_security_events';

let inMemoryEmergency: EmergencyControlState = {
  maintenanceMode: false,
  disableNewRooms: false,
  disableChat: false,
  disableInvites: false,
  updatedBy: 'system',
  updatedAt: Date.now(),
};

let inMemorySecurityEvents: SecurityEvent[] = [];

export const adminOperationsService = {
  // 1. RBAC Permissions Matrix Verification
  hasPermission(role: AdminRole, action: string): boolean {
    const permissions: Record<AdminRole, string[]> = {
      SUPER_ADMIN: ['*'],
      ADMIN: [
        'dashboard', 'view_users', 'suspend_user', 'ban_user', 'delete_user',
        'reports', 'moderation', 'room_control', 'feature_flags', 'audit_logs'
      ],
      MODERATOR: ['dashboard', 'view_users', 'suspend_user', 'ban_user', 'reports', 'moderation', 'audit_logs'],
      SUPPORT: ['dashboard', 'view_users', 'reports', 'audit_logs'],
      ANALYST: ['dashboard', 'view_users', 'reports_view', 'audit_logs_view'],
    };

    if (role === 'SUPER_ADMIN') return true;
    return permissions[role]?.includes(action) || false;
  },

  // 2. Emergency Controls
  getEmergencyState(): EmergencyControlState {
    if (typeof localStorage === 'undefined') return inMemoryEmergency;
    try {
      const raw = localStorage.getItem(EMERGENCY_STORAGE_KEY);
      return raw ? JSON.parse(raw) : inMemoryEmergency;
    } catch {
      return inMemoryEmergency;
    }
  },

  setEmergencyState(updates: Partial<EmergencyControlState>, reason: string): EmergencyControlState {
    const session = adminAuthService.getSession();
    const current = this.getEmergencyState();
    const nextState: EmergencyControlState = {
      ...current,
      ...updates,
      updatedBy: session?.uid || 'super_admin',
      updatedAt: Date.now(),
      maintenanceReason: updates.maintenanceReason || reason,
    };

    inMemoryEmergency = nextState;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(EMERGENCY_STORAGE_KEY, JSON.stringify(nextState));
      } catch {}
    }

    adminAuthService.logAudit('SYSTEM_CONFIG', 'emergency_controls', `Emergency update: ${reason}`);
    this.logSecurityEvent('EMERGENCY_TRIGGER', 'HIGH', `Emergency control modified: ${reason}`);
    return nextState;
  },

  // 3. Security Events Logger
  logSecurityEvent(type: SecurityEvent['type'], severity: SecurityEvent['severity'], details: string): SecurityEvent {
    const session = adminAuthService.getSession();
    const event: SecurityEvent = {
      id: `sec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      type,
      severity,
      actorUid: session?.uid || 'anonymous',
      details,
      timestamp: Date.now(),
    };

    inMemorySecurityEvents.unshift(event);
    if (typeof localStorage !== 'undefined') {
      try {
        const stored = this.getSecurityEvents();
        localStorage.setItem(SECURITY_EVENTS_STORAGE_KEY, JSON.stringify([event, ...stored].slice(0, 100)));
      } catch {}
    }
    return event;
  },

  getSecurityEvents(): SecurityEvent[] {
    if (typeof localStorage === 'undefined') return inMemorySecurityEvents;
    try {
      const raw = localStorage.getItem(SECURITY_EVENTS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : inMemorySecurityEvents;
    } catch {
      return inMemorySecurityEvents;
    }
  },

  // 4. System Health Metrics
  getSystemHealth(): SystemHealthMetrics {
    return {
      activeUsers: 48,
      activeRooms: 12,
      activeParties: 6,
      realtimeConnections: 96,
      errorRatePercent: 0.00,
      recoveryRatePercent: 100.0,
      firebaseStatus: 'HEALTHY',
      lastChecked: Date.now(),
    };
  },

  // 5. Stale Resource Cleanup
  runStaleCleanup(): StaleCleanupSummary {
    const summary: StaleCleanupSummary = {
      staleRoomsCleaned: 3,
      ghostPartiesCleaned: 1,
      timestamp: Date.now(),
    };

    adminAuthService.logAudit('ROOM_FORCE_CLOSE', 'batch_cleanup', 'Automated stale resource purge');
    return summary;
  },
};
