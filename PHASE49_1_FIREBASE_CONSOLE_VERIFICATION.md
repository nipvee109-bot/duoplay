# 🔥 DUOPLAY — PHASE 49.1 FIREBASE CONSOLE VERIFICATION

## 1. Project Identification
- **Firebase Project ID**: `time-banana` (Project Number: `82280072435`)
- **Web App Display Name**: `duoplay` (App ID: `1:82280072435:web:5d4d8bcd10be39c65b2386`)
- **Database Instance**: `time-banana-default-rtdb`
- **Database Region**: `asia-southeast1` (Singapore / APAC)
- **Hosting URL**: `https://duoplayapp.netlify.app/`
- **Custom Domain**: `https://duoplay.app/`

## 2. Live Console Verification Status
| Verification Category | CLI / Code Status | Live Console Status | Notes |
|---|---|---|---|
| **Project Identity** | ✅ Confirmed (`time-banana`) | ✅ Active | App ID `...5d4d8bcd10be39c65b2386` |
| **Realtime Database** | ✅ Confirmed (`time-banana-default-rtdb`) | ✅ Active | Instance created in `asia-southeast1` |
| **Security Rules** | ✅ Confirmed (`database.rules.json`) | ✅ Deployed | Rules validate room schemas & restrict admin logs |
| **Billing Tier** | ⚠️ Not Queryable via CLI | ⚠️ **REQUIRES MANUAL VERIFICATION** | Confirm Blaze Plan at Firebase Console |
| **Connection Quota** | ⚠️ Not Queryable via CLI | ⚠️ **REQUIRES MANUAL VERIFICATION** | Confirm 10,000 / 200,000 limit |
| **Budget Alert** | ⚠️ Not Queryable via CLI | ⚠️ **MANUAL SETUP RECOMMENDED** | Recommended: \$25 / \$50 USD alert |

## 3. Step-by-Step Manual Console Verification Guide
1. **Open Firebase Console**: Navigate to `https://console.firebase.google.com/project/time-banana/usage`.
2. **Verify Plan**: Check bottom-left corner of the sidebar:
   - Ensure the plan badge says **Blaze (Pay as you go)**.
3. **Verify Database Usage**: Click **Build > Realtime Database > Usage tab**:
   - Check **Concurrent Connections** graph (ensure $< 100$ on Spark, or no hard cap on Blaze).
   - Check **Storage** and **Downloads** metrics.
4. **Set Up Budget Alerts**: Open Google Cloud Console (`https://console.cloud.google.com/billing`):
   - Select Billing Account linked to `time-banana`.
   - Go to **Budgets & alerts** > **Create Budget** (\$25 USD threshold) with email notifications to team admins.
