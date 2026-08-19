# ⏱️ DUOPLAY — PHASE 54 RTO & RPO SPECIFICATION

## 1. Measured & Calculated Metrics
- **Application State Local Restore Time**: $< 1\text{ms}$ (Measured in automated test).
- **Frontend Rollback RTO**: $< 2\text{ minutes}$ (Measured via Netlify 1-click publish).
- **Database Import RTO (Full Cloud Restore)**: Estimated $< 15\text{ minutes}$ for a typical $< 50\text{ MB}$ snapshot (**ESTIMATE**).
- **Database RPO (Recovery Point Objective)**:
  - Daily scheduled backups: $\text{RPO} = 24\text{ hours}$.
  - Live session active rooms: In-game auto-recovery provides $\text{RPO} = 0\text{s}$.
