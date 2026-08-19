# 🚀 DUOPLAY — PHASE 40.4 ADMIN ONBOARDING WORKFLOW

## 1. Onboarding a New Administrator
1. Super Admin navigates to `/admin` ➔ **👨‍💼 จัดการสิทธิ์ Admin** tab.
2. Enter the new administrator's Email, Name, and desired Role (`ADMIN`, `MODERATOR`, `SUPPORT`, `ANALYST`).
3. Provide an onboarding reason for the audit ledger.
4. Backend provisions custom claims in Firebase and records an `ADMIN_CREATE` audit entry.
5. New administrator signs in at `https://duoplay.app/admin/login` using their Firebase Auth credentials.
