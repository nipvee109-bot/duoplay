# 🚨 DUOPLAY — PHASE 53 DISASTER RECOVERY PLAN

## 1. Disaster Scenarios & Recovery Runbook

| Disaster Scenario | Recovery Procedure | Target RTO | Target RPO |
|---|---|---|---|
| **Database Corruption** | Import latest JSON export / restore GCP GCS backup | $< 30\text{ min}$ (NOT VERIFIED) | 24 hours |
| **Accidental Code Bug / Bad Deploy** | 1-Click rollback to previous immutable release in Netlify | $< 2\text{ min}$ | 0 minutes |
| **Security Credential Leak** | Rotate Firebase API Keys & Admin credentials in GCP IAM | $< 15\text{ min}$ | 0 minutes |
| **Host Disconnect During Match** | Automatic Host Migration promoted earliest-joined player | $< 1\text{ sec}$ (VERIFIED) | 0 minutes |
| **Stuck Game Session** | Watchdog auto-recovery advances round after timeout | $< 3\text{ sec}$ (VERIFIED) | 0 minutes |

## 2. RTO / RPO Statement
- In-Game Session Recovery: **RTO $< 3\text{s}$, RPO 0s (VERIFIED)**.
- Infrastructure Disaster Recovery: **RTO $< 30\text{m}$, RPO 24h (NOT VERIFIED IN DRILL)**.
