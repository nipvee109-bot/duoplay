# 🔐 DUOPLAY — PHASE 40.3 ADMIN ACCESS & LOGIN GUIDE

## 1. Production Admin Access Points
- **Admin Login Portal**: `https://duoplay.app/admin/login`
- **Admin Control Plane**: `https://duoplay.app/admin`

## 2. Standard Login Flow
1. Open `https://duoplay.app/admin/login` in your browser.
2. Enter your authorized Admin Email and Password.
3. Click `[ 🔐 เข้าสู่ระบบ Admin ]`.
4. Firebase Authentication validates identity and verifies custom claim token (`auth.token.admin === true`).
5. Upon successful authorization, user is securely redirected to the Operations Dashboard at `/admin`.
6. If credentials lack admin claims, access is immediately blocked and user is redirected back to `/admin/login`.

## 3. Supported RBAC Roles
- `SUPER_ADMIN`: Full root system control, emergency kill switches, and feature flag management.
- `ADMIN`: Standard operations, user suspension/ban, room force-closures, reports moderation.
- `MODERATOR`: Report reviews, warnings, and user mutes.
- `SUPPORT`: User lookup and report inspections.
- `ANALYST`: Read-only access to analytics, audit logs, and game health.
