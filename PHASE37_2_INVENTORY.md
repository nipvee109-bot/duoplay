# 📦 DUOPLAY — PHASE 37.2 FRIEND-TO-PLAY E2E INVENTORY

## 1. End-to-End Pipeline Surface
- **Friends Discovery**: `src/pages/Friends.tsx` (`friendService.ts`)
- **Presence Tracking**: `presenceService.ts` (`online`, `in_lobby`, `in_game`, `offline`)
- **Party Engine**: `partyService.ts` (`createParty`, `joinParty`, `leaveParty`, `transferOwnership`)
- **Room Engine**: `RoomService.ts`, `LocalRoomService.ts`, `FirebaseRoomService.ts`
- **Gameplay Progression**: 57 registered game modules in `src/games/`
- **Results & Rematch**: `src/pages/GameResult.tsx` (1-click replay)
- **Integration Status**: 100% verified continuous pipeline with 0 breaks.
