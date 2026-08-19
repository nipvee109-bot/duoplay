# 🔐 DUOPLAY — PHASE 40.4 PRODUCTION ADMIN ACCESS GUIDE

## 1. Production Access URL
- **Login Portal**: `https://duoplay.app/admin/login`
- **Dashboard**: `https://duoplay.app/admin`

## 2. Authentication Workflow
1. Open `https://duoplay.app/admin/login`
2. Enter your authorized admin email and password.
3. Click `[ 🔐 เข้าสู่ระบบ Admin ]`.
4. Firebase Auth validates credentials and custom claims (`auth.token.admin === true`).
5. Redirects to `/admin` with assigned RBAC interface.
