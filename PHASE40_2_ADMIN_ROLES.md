# 🛡️ DUOPLAY — PHASE 40.2 RBAC ROLE MODEL & PERMISSION MATRIX

## 1. Role-Based Access Control Matrix

| Capability | SUPER_ADMIN | ADMIN | MODERATOR | SUPPORT | ANALYST |
|---|:---:|:---:|:---:|:---:|:---:|
| **Dashboard** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **View Users** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Suspend User** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Ban User** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Delete User** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Reports** | ✅ | ✅ | ✅ | ✅ | 👁️ (View) |
| **Moderation** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Room Control** | ✅ | ✅ | ❌ | ❌ | 👁️ (View) |
| **Feature Flags** | ✅ | ✅ (Scoped) | ❌ | ❌ | ❌ |
| **Emergency Controls** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Audit Logs** | ✅ | ✅ | ✅ | ✅ | 👁️ (View) |
