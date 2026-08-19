# 🔐 DUOPLAY — PHASE 40.1 ADMIN AUTHENTICATION & RBAC

## 1. Authentication Lifecycle (`adminAuthService.ts`)
- **Login**: Email + Password processed through Firebase Authentication.
- **Role Verification**: Verified against server-issued custom claims (`auth.token.admin === true`).
- **Session Security**: Session token with timestamp and clear logout mechanism.
- **Unauthorized Handling**: Immediate redirect to `/admin/login` with access denial toast.
