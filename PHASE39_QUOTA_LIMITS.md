# 📋 DUOPLAY — PHASE 39 INFRASTRUCTURE QUOTAS & LIMITS

## 1. Firebase Service Limits Reference
- **Simultaneous Connections**: Up to 200,000 per database instance.
- **Simultaneous Listeners per Client**: Standard practice $< 10$ active listeners (DuoPlay uses $1\text{--}3$).
- **Write Payload Size**: Max 256MB (DuoPlay operations $< 2\text{KB}$).
- **Status**: Well within all tier boundaries.
