# 📦 DUOPLAY — PHASE 37 SOCIAL & COMMUNITY INVENTORY REPORT

## 1. System Inventory & Social Surface
- **Frontend Architecture**: React 19 + TypeScript + Vite 8 + TailwindCSS 4
- **Social Services Inventory**:
  - `friendService.ts`: Friend list management, friend request sending/accepting, auto-deduplication.
  - `presenceService.ts`: Real-time presence tracking (`online`, `in_lobby`, `in_game`, `offline`) with 30s heartbeat.
  - `partyService.ts`: Party formation (`createParty`, `joinParty`, `kickMember`, `transferOwnership`, `leaveParty`).
  - `chatService.ts`: Room-scoped text chat, 200-character clamp, rate limiting, and real-time message stream.
  - `reportService.ts`: Player blocking (`blockPlayer`, `unblockPlayer`, `isBlocked`) and reporting (`reportPlayer`).
  - `notificationService.ts`: In-app notification queue and toast dispatcher.
  - `achievementService.ts`: Social achievements (`room_host_pro`, `party_starter`, `first_match`).
  - `featureFlagService.ts`: Granular feature controls.
- **Privacy & Safety Perimeter**: Strict isolation, zero PII, write-only feedback & report collections.
