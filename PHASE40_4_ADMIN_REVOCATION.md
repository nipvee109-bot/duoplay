# 🚫 DUOPLAY — PHASE 40.4 ADMIN REVOCATION POLICY

## 1. Revocation Workflow
- **Effect**: Custom claim `admin: false` is set; refresh tokens revoked via Firebase Admin SDK.
- **Permanent**: Revoked accounts cannot sign in to `/admin` under any circumstances.
- **Safety**: System prevents revoking the last active Super Admin.
