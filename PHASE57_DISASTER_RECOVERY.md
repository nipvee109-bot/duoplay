# 🚨 DUOPLAY — PHASE 57 DISASTER RECOVERY RUNBOOK

## 1. Scenario Recovery Procedures
1. **Accidental Database Truncation**: Import JSON backup via Firebase Console.
2. **Bad Frontend Deployment**: 1-Click Netlify rollback to previous deploy.
3. **Session Desynchronization**: Watchdog auto-recovery resyncs active rooms in $< 3\text{s}$.
4. **Host Departure**: Host migration transfers leadership to earliest-joined player in $< 1\text{s}$.
