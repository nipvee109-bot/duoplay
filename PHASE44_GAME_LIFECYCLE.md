# 🔄 DUOPLAY — PHASE 44 GAME LIFECYCLE MANAGEMENT

## 1. Lifecycle State Machine
- `DRAFT` $\rightarrow$ `DEVELOPMENT` $\rightarrow$ `STAGING` $\rightarrow$ `INTERNAL` $\rightarrow$ `LIMITED` $\rightarrow$ `PRODUCTION` $\rightarrow$ `WATCH` $\rightarrow$ `DISABLED` $\rightarrow$ `RETIRED`.
- **Transitions**: Governed through `adminOperationsService.ts` and `featureFlagService.ts`.
