# ⚙️ DUOPLAY — PHASE 40.4 FIRST SUPER ADMIN SETUP

## 1. Initial Root Admin Bootstrap Workflow
```
Step 1: Create user in Firebase Console -> Authentication -> Users -> Add User
Step 2: Execute Admin Script via Firebase Admin SDK:
        admin.auth().setCustomUserClaims(targetUid, { admin: true, role: 'SUPER_ADMIN' })
Step 3: User logs in at https://duoplay.app/admin/login
Step 4: Full SUPER_ADMIN access verified on Operations Dashboard
```
- **Security Rule**: Zero hardcoded master secrets or plain passwords in frontend code.
