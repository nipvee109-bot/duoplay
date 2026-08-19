# 🚨 DUOPLAY — PHASE 35 PRODUCTION ERROR TRIAGE & INCIDENT WORKFLOW

## 1. Incident Severity Definitions & Response SLAs

| Severity | Definition | Target SLA | Escalation Protocol |
|---|---|---|---|
| **P0 (Critical Outage)** | Entire site inaccessible or Firebase connection permanently broken. | Immediate (< 15 mins) | Rollback to previous immutable release SHA on Netlify; alert team. |
| **P1 (Core Feature Broken)** | Next Round or Rematch blocked across multiple games. | < 2 hours | Hotfix via `safeAdvanceRound` / transition hook pipeline. |
| **P2 (Significant UX Issue)** | Specific game interaction bug or visual clipping on specific device. | < 24 hours | Dedicated game fix + regression test. |
| **P3 / P4 (Minor / Improvement)** | Typos, styling polish, minor audio latency. | Next release sprint | Backlog prioritization. |

---

## 2. Standardized Incident Triage Workflow
```
[1. ERROR DETECTED via errorMonitoring / Sentry]
  ↓
[2. CLASSIFY & ASSIGN SEVERITY (P0-P4)]
  ↓
[3. ISOLATE & REPRODUCE in local environment]
  ↓
[4. IDENTIFY ROOT CAUSE & CODE LOCATION]
  ↓
[5. APPLY MINIMAL TARGETED FIX]
  ↓
[6. RUN TARGETED TEST + 57-GAME REGRESSION]
  ↓
[7. COMPILE PRODUCTION BUILD (`npm run build`)]
  ↓
[8. DEPLOY TO PRODUCTION]
  ↓
[9. POST-DEPLOY MONITORING & LOGGING]
```
