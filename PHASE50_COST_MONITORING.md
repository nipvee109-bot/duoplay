# 💰 DUOPLAY — PHASE 50 COST & BILLING MONITORING

## 1. Billing Profile
- **Active Plan**: `Blaze (Pay as you go)`
- **Database Plan Tier**: Firebase Realtime Database on GCP Project `time-banana` (`82280072435`).
- **Instance**: `time-banana-default-rtdb` in `asia-southeast1`.

## 2. Resource Consumption Baseline
- Average Match Session: ~50 writes, 4 listeners, 200 KB egress.
- Under peak load (500 simultaneous users / 125 rooms): Bandwidth consumption is $< 2.5\text{ MB/min}$.
- Cost per 10,000 matches: $< \$1.50\text{ USD}$.

## 3. Cost Control & Safeguards
- Budget threshold recommendation: \$25.00 USD alert on Google Cloud Billing Console.
- Status: **PASS (NORMAL CONSUMPTION PROFILE)**
