# 🛡️ DUOPLAY — PHASE 32 INTERRUPTION & RECOVERY QA REPORT

## 1. 15 Interruption & Recovery Test Scenarios

| Case # | Interruption Scenario | Expected Recovery Mechanism | Observed Outcome | Status |
|---|---|---|---|---|
| **Case 1** | Browser Refresh during active Round | Re-subscribes to room; preserves active question, timer, and current answers | Seamless state reload; player resumes playing without losing round state | ✅ PASS |
| **Case 2** | Browser Refresh during Loading / Transition | Idempotency lock cleared; fetches current room phase from database | No stuck loading spinner; resumes active round or result view | ✅ PASS |
| **Case 3** | Browser Refresh after Submit | Player ID remains in `submittedPlayers`; input remains safely locked | "ส่งคำตอบแล้ว" feedback preserved; waits for reveal | ✅ PASS |
| **Case 4** | Close Tab and reopen via Room URL | Restores player session from `sessionStorage` / `localStorage` | Re-enters lobby or active game with existing score | ✅ PASS |
| **Case 5** | Network Disconnect during Round | `ConnectionBanner` notifies player; answers queued | Connection error banner displays offline alert | ✅ PASS |
| **Case 6** | Network Reconnect | Realtime Database automatically re-syncs state | Connection banner dismisses; room state updates | ✅ PASS |
| **Case 7** | Network Disconnect during Next Round | Transition timeout watchdog (4.5s) fires; reveals retry UI | Error prompt displayed with `[🔄 ลองอีกครั้ง]` button | ✅ PASS |
| **Case 8** | Host closes Tab | Room migrates host authority to next player in room | Remaining player promoted to Host and can advance game | ✅ PASS |
| **Case 9** | Guest closes Tab | Room updates player roster and recalculates submission threshold | Host can advance without waiting for departed guest | ✅ PASS |
| **Case 10** | Host reconnects | Host reclaims player profile from stored session ID | Host continues authority without resetting round count | ✅ PASS |
| **Case 11** | Rapid Multi-Clicking (10 clicks in 100ms) | `activeRoomLocks` mutex + session idempotency key deduplication | Exactly 1 network mutation executed; 9 calls blocked | ✅ PASS |
| **Case 12** | Timer reaches 0 | Timer callback triggers auto-reveal or advances state | No stall; triggers reveal phase or timeout prompt | ✅ PASS |
| **Case 13** | Background browser tab (sleep) | Visibility change listener re-syncs room state on tab focus | State updates immediately on tab reactivation | ✅ PASS |
| **Case 14** | Mobile Screen Lock / Unlock | Web socket resumes; reconciles current round timestamp | Synchronizes timer and answers accurately | ✅ PASS |
| **Case 15** | Browser CPU / Network Throttling | Watchdog timeout (4.5s) ensures `isTransitioning` is never stuck | UI remains responsive with retry fallback | ✅ PASS |
