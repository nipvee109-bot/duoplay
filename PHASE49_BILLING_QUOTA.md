# 💰 DUOPLAY — PHASE 49 BILLING & QUOTA VERIFICATION GUIDE

## 1. Automated Findings
- Resource consumption per game match: ~50 writes, 4 listeners, 200 KB egress.
- Under 500 concurrent users: Database bandwidth footprint is $< 2.5\text{ MB/min}$, well within typical Firebase Blaze plan allowances.

## 2. Live Console Verification Checklist
Since billing account activation and quota caps are enforced outside client source code, please verify the following in the **Firebase Console**:
1. **Billing Plan**: Confirm the project is on the **Blaze (Pay-as-you-go)** plan to allow more than 100 simultaneous connections.
2. **Usage & Limits Tab**: Confirm Realtime Database concurrent connections cap is set to $10,000$ (default for Blaze).
3. **Budget Alerts**: Set a GCP Budget Alert (e.g., \$25 / \$50 USD) with email alerts to project admins.

**Status**: ⚠️ **REQUIRES LIVE CONSOLE VERIFICATION**
