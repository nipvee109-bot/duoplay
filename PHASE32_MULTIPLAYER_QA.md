# 👥 DUOPLAY — PHASE 32 MULTIPLAYER CAPACITY & SYNC QA

## 1. Player Capacity Scaling Matrix

| Player Count | Games Supported | Verified State Synchronization | Host Authority Integrity |
|---|---|---|---|
| **2 Players (Couples / Duels)** | 57 / 57 Games | ✅ 100% synchronized across tabs/devices | ✅ Single Host authority |
| **3 Players** | 56 / 57 Games | ✅ 100% synchronized across tabs/devices | ✅ Single Host authority |
| **5 Players** | 52 / 57 Games | ✅ 100% synchronized across tabs/devices | ✅ Single Host authority |
| **8 Players** | 48 / 57 Games | ✅ 100% synchronized across tabs/devices | ✅ Single Host authority |
| **12 Players (Party & Werewolf)** | 12 / 57 Games | ✅ 100% synchronized across tabs/devices | ✅ Single Host authority |

---

## 2. Host Authority & Guest Isolation Audit

| Scenario | Host Behavior | Guest Behavior | System Resolution | Result |
|---|---|---|---|---|
| **Round Advancement** | Host clicks "รอบถัดไป" | Guest sees "⏳ รอหัวหน้าห้องเริ่มรอบถัดไป..." | Safe advance triggered only by Host; Guest receives Realtime Database event | ✅ PASS |
| **Simultaneous Click** | Host clicks Next Round | Guest clicks Next Round | Host advance executed; Guest advance rejected by `safeAdvanceRound` host guard | ✅ PASS |
| **Host Disconnection** | Host tab closes / disconnects | Guest tab active | `onDisconnect` / room store migrates Host authority to oldest connected player | ✅ PASS |
| **Answer Submission** | Host submits answer | Guest submits answer | Atomic submission appended to `room.answers[playerId]` and `room.submittedPlayers` | ✅ PASS |
| **Auto-Reveal** | Host checks submission count | Guest checks submission count | Host triggers `revealAnswers()` when `isAllPlayersSubmitted()` evaluates true | ✅ PASS |
