# ⚙️ DUOPLAY — PHASE 40.3 FIRST ADMIN BOOTSTRAP GUIDE

## 1. Initial Production Admin Setup Workflow
> [!IMPORTANT]
> Admin accounts MUST NEVER be created by client-side scripts or hardcoded frontend credentials.

```
Step 1: Create User Account in Firebase Console -> Authentication -> Users -> Add User
Step 2: Use Firebase Admin SDK or Cloud Function to set custom user claims:
        admin.auth().setCustomUserClaims(targetUid, { admin: true, role: 'SUPER_ADMIN' })
Step 3: User refreshes ID token or logs in via https://duoplay.app/admin/login
Step 4: User is granted access to /admin with SUPER_ADMIN privileges
```

## 2. Revoking Admin Access
```
admin.auth().setCustomUserClaims(targetUid, { admin: false, role: null })
admin.auth().revokeRefreshTokens(targetUid)
```
On subsequent token refresh, the client session is immediately invalidated.
