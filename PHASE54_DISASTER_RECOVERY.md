# 🚨 DUOPLAY — PHASE 54 DISASTER RECOVERY RUNBOOK

## 1. Scenario Recovery Steps
1. **Accidental Database Truncation**:
   - Open Firebase Console > Realtime Database > Import JSON.
   - Upload latest validated `.json` snapshot from backup storage.
2. **Frontend Deployment Regression**:
   - Open Netlify Dashboard > Deploys.
   - Select previous successful build and click **Publish Deploy**.
3. **Malicious Actor Flooding**:
   - Lock affected room paths via `database.rules.json` update.
   - Deploy rules via `firebase deploy --only database`.
