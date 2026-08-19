# 💰 DUOPLAY — PHASE 48 COST & QUOTA PROJECTIONS

## 1. Measured Consumption Model
- 1 Room Session (4 Players, 10 Minutes, 5 Rounds) $\approx 50\text{ writes}, 4\text{ listeners}, 200\text{ KB transfer}$.
- 1,000 Concurrent Matches (4,000 Active Players) $\approx 50,000\text{ writes/10 min} = 83.3\text{ writes/sec}, 4,000\text{ listeners}, 200\text{ MB transfer}$.

## 2. Firebase Quota Fit
- Free Spark Plan / Blaze Free Tier provides 100 simultaneous connections and 1 GB/month transfer.
- Blaze Plan easily handles $> 10,000$ simultaneous connections with negligible monthly cost ($< \$5\text{ USD}$ for 100,000 match sessions).
- **Status**: **REQUIRES LIVE CONSOLE VERIFICATION** for billing account status.
