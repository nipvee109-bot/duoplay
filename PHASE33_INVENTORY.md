# 📦 DUOPLAY — PHASE 33 PROJECT INVENTORY & SYSTEM ARCHITECTURE

## 1. System Overview & Technology Stack
- **Framework**: React 19 (`react` 19.2.8, `react-dom` 19.2.8) + TypeScript 6 (`~6.0.2`)
- **Build Tool / Bundler**: Vite 8 (`vite` ^8.2.0, `@vitejs/plugin-react` ^6.0.4)
- **Styling**: TailwindCSS 4 (`tailwindcss` ^4.3.3, `@tailwindcss/postcss` ^4.3.3)
- **State Management**: Zustand 5 (`zustand` ^5.0.15)
- **Multiplayer / Backend**: Firebase Realtime Database (`firebase` ^12.17.1) with client fallback to LocalRoomService (`BroadcastChannel` + `localStorage`)
- **Routing**: React Router 7 (`react-router-dom` ^7.18.2)
- **Animation & FX**: Framer Motion (`framer-motion` ^13.1.0)
- **Icons**: Lucide React (`lucide-react` ^1.31.0)
- **Utility / QR**: QRCode (`qrcode` ^1.5.4, `@types/qrcode` ^1.5.6)
- **Toasts**: React Hot Toast (`react-hot-toast` ^2.6.0)

---

## 2. Directory & Module Breakdown

### 2.1 Core Services (`src/services/`)
- `RoomService.ts`: Abstract IRoomService interface.
- `FirebaseRoomService.ts`: Realtime Database cloud synchronizer, atomic mutations, presence, disconnections.
- `LocalRoomService.ts`: Offline multi-tab BroadcastChannel room service.
- `presenceService.ts`: Realtime user presence and heartbeat.
- `rateLimitService.ts`: Chat, Room creation, and Action rate-limiting.
- `errorMonitoring.ts`: Global client error and unhandled promise rejection tracking.
- `analyticsService.ts`: Event metrics and telemetry.
- `chatService.ts`, `achievementService.ts`, `profileService.ts`, `moderationService.ts`, `reportService.ts`, `publicRoomService.ts`.

### 2.2 Game Engine & Utilities (`src/games/utils/`)
- `dynamicContentEngine.ts`: Session lifecycle, seeded entropy generator, anti-repeat registry.
- `gameRecoveryUtils.ts`: Session-scoped transition mutex, corrupted state repair, auto-recovery.
- `roundTransitionDebugger.ts`: Structured transition telemetry logger.
- `useHostRoundTransition.ts`: 4500ms watchdog protected hook for dedicated game transitions.
- `gameFlowUtils.ts`: Clean Firebase payload serialization and question normalizers.

### 2.3 Security & Production Surface
- `database.rules.json`: Strict JSON schema validation for `/rooms/$roomId`, `/chats/$roomId`, `/reports/$reportId`, `/presence/$playerKey`, `/ratings/$gameId`.
- `.env.local` / `.env.example`: Public Firebase config parameters only; 0 private keys or service account credentials in bundle.

---

## 3. Dependency Health Audit
- **Unused Dependencies**: 0
- **Vulnerabilities**: 0
- **Duplicate Packages**: 0
- **Dev-only Isolation**: `oxlint`, `tailwindcss`, `@types/*` cleanly isolated in `devDependencies`.
