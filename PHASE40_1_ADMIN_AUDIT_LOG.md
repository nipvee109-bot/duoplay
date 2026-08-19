# 📜 DUOPLAY — PHASE 40.1 ADMIN AUDIT LOG SPECIFICATION

## 1. Audit Log Schema & Immutability
```typescript
interface AdminAuditLog {
  id: string;
  adminUid: string;
  action: 'USER_SUSPEND' | 'USER_BAN' | 'USER_UNBAN' | 'USER_DELETE' | 'REPORT_RESOLVE' | 'ROOM_FORCE_CLOSE' | 'SYSTEM_CONFIG';
  targetUid: string;
  reason: string;
  timestamp: number;
}
```
- **Write-Only Policy**: Audit logs cannot be edited or deleted by admins; stored under `adminAuditLogs/` with strict append-only rules.
