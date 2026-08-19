# 💳 DUOPLAY — PHASE 49.1 BILLING AUDIT

## 1. Billing Plan Distinctions
- **Spark Plan (Free)**:
  - Simultaneous Connections: 100 max.
  - Storage: 1 GB.
  - Monthly Download: 10 GB.
  - Suitable for staging and development.
- **Blaze Plan (Pay as you go)**:
  - Simultaneous Connections: Up to 200,000 per database instance.
  - Multiple database instances supported.
  - Essential for public launch (> 100 simultaneous players).

## 2. Audit Status
- **CLI / Programmatic Query**: Firebase CLI does not expose billing state directly without billing account owner credentials.
- **Billing Status**: ⚠️ **REQUIRES MANUAL FIREBASE CONSOLE VERIFICATION**

## 3. Developer Action Item
- Check `https://console.firebase.google.com/project/time-banana/usage` to confirm the active plan is **Blaze**.
