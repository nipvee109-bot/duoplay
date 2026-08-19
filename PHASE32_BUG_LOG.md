# 🐛 DUOPLAY — PHASE 32 BUG LOG & RESOLUTION LEDGER

## 1. Resolved Bug Registry

### BUG-001: Reaction Duel Next Round Button Handler Not Wired
- **Game**: `reaction-duel`
- **Device**: All Devices (Android / iOS / Desktop)
- **Round**: Round 1 $\rightarrow$ Round 2
- **Action**: Host clicked "รอบถัดไป" button
- **Expected**: Advance to Round 2
- **Actual**: Nothing happened (button was unresponsive)
- **Root Cause**: `<Button onClick={handleStartNext}>` referenced an undefined identifier.
- **File**: [`src/pages/games/ReactionDuel.tsx`](file:///C:/Users/fix/.gemini/antigravity/scratch/duoplay/src/pages/games/ReactionDuel.tsx)
- **Fix**: Bound onClick handler to `() => { sound.playClick(); safeNext(); }` from `useHostRoundTransition`.
- **Regression Test**: `scripts/audit-real-round-transitions.ts`
- **Status**: **FIXED & VERIFIED**

---

### BUG-002: Rematch Session Idempotency Key Collision in Same Room
- **Game**: All Games on Rematch
- **Device**: All Devices
- **Round**: Rematch Round 1
- **Action**: Player clicked Rematch and then clicked "รอบถัดไป"
- **Expected**: Advance to Round 2 of the new match
- **Actual**: Blocked with "Transition was already executed"
- **Root Cause**: `transitionKey` was formed without `gameSessionId`, so keys from the first game blocked the rematch.
- **File**: [`src/games/utils/gameRecoveryUtils.ts`](file:///C:/Users/fix/.gemini/antigravity/scratch/duoplay/src/games/utils/gameRecoveryUtils.ts)
- **Fix**: Updated `transitionKey` format to `${roomId}_${gameType}_${sessionKey}_r${currentRound}_next`.
- **Regression Test**: `scripts/test-rematch-transition.ts`
- **Status**: **FIXED & VERIFIED**

---

### BUG-003: Pre-consumed Idempotency Key during Game Startup
- **Game**: `charades`, `draw-and-guess`
- **Device**: All Devices
- **Round**: Round 1
- **Action**: Game started $\rightarrow$ Round 1 ended $\rightarrow$ Host clicked "รอบถัดไป"
- **Expected**: Advance to Round 2
- **Actual**: Blocked because startup effect invoked `safeNext()` and registered Round 1 key prematurely.
- **Root Cause**: `useEffect` on start invoked `safeNext()` instead of directly initializing Round 1 state.
- **Files**: [`src/pages/games/Charades.tsx`](file:///C:/Users/fix/.gemini/antigravity/scratch/duoplay/src/pages/games/Charades.tsx), [`src/pages/games/DrawAndGuess.tsx`](file:///C:/Users/fix/.gemini/antigravity/scratch/duoplay/src/pages/games/DrawAndGuess.tsx)
- **Fix**: Replaced startup effect with direct `startNewGameSession` and `nextRound(q1)`.
- **Regression Test**: `scripts/audit-real-round-transitions.ts`
- **Status**: **FIXED & VERIFIED**

---

### BUG-004: Premature Game Termination on Word Chain Timeout
- **Game**: `word-chain`
- **Device**: All Devices
- **Round**: Round 1-14
- **Action**: Timer reached 0 $\rightarrow$ Host clicked "รอบถัดไป"
- **Expected**: Start next round with a fresh starter word
- **Actual**: Game finished immediately
- **Root Cause**: `if (room.currentRound >= maxRounds || timeLeft === 0) finishGame()`.
- **File**: [`src/pages/games/WordChain.tsx`](file:///C:/Users/fix/.gemini/antigravity/scratch/duoplay/src/pages/games/WordChain.tsx)
- **Fix**: Only finish game when `room.currentRound >= maxRounds`.
- **Regression Test**: `scripts/audit-real-round-transitions.ts`
- **Status**: **FIXED & VERIFIED**

---

### BUG-005: Question Metadata Stripping in Firebase Serializer
- **Game**: All Dynamic Games
- **Device**: All Devices
- **Round**: Round 2+
- **Action**: Guest observes question card
- **Expected**: Guest sees variant name and difficulty badge
- **Actual**: Badges were missing for Guest players
- **Root Cause**: `cleanQuestion()` in FirebaseRoomService omitted `variantId`, `variantName`, `difficulty`, `timeLimit`, `metadata`.
- **File**: [`src/services/FirebaseRoomService.ts`](file:///C:/Users/fix/.gemini/antigravity/scratch/duoplay/src/services/FirebaseRoomService.ts)
- **Fix**: Included all metadata fields in `cleanQuestion()`.
- **Regression Test**: `scripts/test-phase30-stuck-debug.ts`
- **Status**: **FIXED & VERIFIED**

---

### BUG-006: Permanent Loading State on Network Hiccup
- **Game**: All Games
- **Device**: All Devices
- **Round**: Any Next Round
- **Action**: Network delay during Next Round click
- **Expected**: Loading state resets with retry option
- **Actual**: Button stayed in "⏳ กำลังเปลี่ยนรอบ..." indefinitely
- **Root Cause**: `setIsTransitioning(true)` lacked watchdog timeout protection.
- **Files**: [`src/games/utils/useHostRoundTransition.ts`](file:///C:/Users/fix/.gemini/antigravity/scratch/duoplay/src/games/utils/useHostRoundTransition.ts), [`src/pages/games/UniversalGame.tsx`](file:///C:/Users/fix/.gemini/antigravity/scratch/duoplay/src/pages/games/UniversalGame.tsx)
- **Fix**: Added 4.5s watchdog timer that auto-clears `isTransitioning` and renders retry UI.
- **Regression Test**: `scripts/test-firebase-failure-recovery.ts`
- **Status**: **FIXED & VERIFIED**
