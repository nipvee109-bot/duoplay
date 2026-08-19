# 📦 DUOPLAY — PHASE 37.1 FRIEND UX & ENTRY POINT INVENTORY

## 1. Inventory & Integration Touchpoints
- **Friend Services**: `src/services/friendService.ts` (`getFriends`, `sendFriendRequest`, `removeFriend`, `getFriendRequests`).
- **Friends Page UI**: `src/pages/Friends.tsx` with 3 core tabs (Friends List, Search & Add Friend, Friend Requests).
- **Navigation Integration**:
  - Desktop Navbar (`src/components/layout/Navbar.tsx`): `👥 เพื่อน` with live pending request badge.
  - Mobile BottomNav (`src/components/layout/BottomNav.tsx`): `👥 เพื่อน` with live pending request badge.
- **Profile Integration**: `src/components/profile/ProfileModal.tsx` provides quick link to `/friends`.
- **Party Integration**: `partyService.ts` integration with 1-click `[🎉 ชวนเข้าปาร์ตี้]` and `[🎮 ชวนเล่นเกม]`.
