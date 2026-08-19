# 🔐 DUOPLAY — PHASE 40.3.1 ADMIN ACCESS & LOGIN FLOW

## 1. Production Login Gateway
- **URL**: `https://duoplay.app/admin/login`
- **UI Specification**:
  - `🎮 DuoPlay Admin` title
  - Email & Password fields
  - `[ 🔐 เข้าสู่ระบบ Admin ]` button
  - Firebase Authentication + Custom Claims verification
- **Authorization Guard**:
  - Unauthenticated access to `/admin` immediately redirects to `/admin/login`.
  - Non-admin users attempting to log in are denied entry.
