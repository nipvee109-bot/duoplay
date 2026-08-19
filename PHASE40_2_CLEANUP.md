# 🧹 DUOPLAY — PHASE 40.2 STALE RESOURCE CLEANUP

## 1. Automated Purge Policies
- **Stale Rooms**: Rooms with 0 active players or inactive for $> 60\text{ minutes}$ automatically marked for cleanup.
- **Ghost Parties**: Parties with empty membership purged.
- **Batch Safety**: Cleanup operations capped at 50 records per run with dry-run verification.
