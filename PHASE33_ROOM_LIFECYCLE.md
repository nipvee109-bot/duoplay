# 🔄 DUOPLAY — PHASE 33 ROOM LIFECYCLE & CLEANUP AUDIT

## 1. Lifecycle Progression States
The room lifecycle transitions through well-defined deterministic states:
```
[CREATE] -> WAITING (Lobby) -> PLAYING (Round 1..N) -> FINISHED (Result) -> REMATCH (New Session) -> CLOSED -> CLEANUP
```

---

## 2. Transition Audit Matrix

| State Transition | Triggers / Conditions | State Updates | Cleanup / Isolation | Status |
|---|---|---|---|---|
| **CREATE $\rightarrow$ WAITING** | Host inputs name, selects game | Room created with 6-char code; `status: 'waiting'`, `hostId` assigned. | Initialized with 0 answers | ✅ PASS |
| **JOIN $\rightarrow$ WAITING** | Guest enters code / clicks invite link | Appends guest to `room.players`; checks max player capacity. | Rate-limited join attempts | ✅ PASS |
| **WAITING $\rightarrow$ PLAYING** | Host clicks "เริ่มเกม" | `status: 'playing'`, `gamePhase: 'starting'`, `currentRound: 1`. | Initializes round 1 session | ✅ PASS |
| **PLAYING $\rightarrow$ ROUND N+1** | Host clicks "รอบถัดไป" | Atomic update of `currentQuestion`, `currentRound += 1`, resets answers. | Answers / submittedPlayers flushed | ✅ PASS |
| **PLAYING $\rightarrow$ FINISHED** | Round reaches `maxRounds` or host finishes | `status: 'finished'`, `gamePhase: 'finished'`. | Results computed & preserved | ✅ PASS |
| **FINISHED $\rightarrow$ REMATCH** | Host clicks "เล่นอีกครั้ง" | Fresh `gameSessionId` + seed created; `status: 'playing'`, `currentRound: 1`. | Used content IDs reset per session | ✅ PASS |
| **Host Departure** | Host leaves / tab closes | Host authority migrates to oldest remaining player in `players`. | Game continues without deadlock | ✅ PASS |
| **Empty Room Cleanup** | Last player leaves room | Entire `/rooms/$roomId` and `/roomCodes/$roomCode` deleted from database. | 0 Ghost Rooms accumulate | ✅ PASS |
