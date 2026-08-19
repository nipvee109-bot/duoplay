# 🏛️ DUOPLAY — PHASE 40.1 SECURE ADMIN ARCHITECTURE

## 1. Control Plane Separation
```
Player Application Domain (Public / Authenticated Players)
----------------------------------------------------------
[ / ] [ /games ] [ /friends ] [ /lobby ] [ /game ] [ /profile ]

Admin Control Plane (Restricted / Verified Claims Only)
----------------------------------------------------------
[ /admin/login ] -> Firebase Auth -> Custom Claims (`auth.token.admin === true`)
       │
       ▼
[ /admin ] Dashboard
       ├── 👥 [ /admin/users ] (Search, Suspend, Ban, Delete)
       ├── 🚨 [ /admin/reports ] (Moderation Queue)
       ├── 🏠 [ /admin/rooms ] (Active Rooms & Force Close)
       └── 📜 [ /admin/audit ] (Immutable Audit Ledger)
```
- **Zero Frontend Hardcoded Secrets**: Access strictly validated against Firebase Authentication tokens.
