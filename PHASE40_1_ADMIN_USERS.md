# 👥 DUOPLAY — PHASE 40.1 ADMIN USER MANAGEMENT

## 1. Capabilities & Controls (`adminUserService.ts`)
- **User Lookup**: Search by UID, display name, or partial keyword.
- **Status Lifecycle**: `ACTIVE` $\longleftrightarrow$ `SUSPENDED` $\longleftrightarrow$ `BANNED` $\longleftrightarrow$ `DELETED`.
- **Cascade Deletion Policy**: Marks account as `DELETED`, clears active presence, dissolves party membership, while retaining audit records for legal and moderation compliance.
