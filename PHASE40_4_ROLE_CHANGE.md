# 🔄 DUOPLAY — PHASE 40.4 ADMIN ROLE CHANGE & PROPAGATION

## 1. Role Change Procedure
- **Authorization**: Only `SUPER_ADMIN` can promote, demote, or modify roles.
- **Propagation**: Role changes require an ID token refresh to apply new custom claims on the client.
- **Audit Requirement**: Records `previousRole`, `newRole`, `changedBy`, `reason`, and timestamp.
