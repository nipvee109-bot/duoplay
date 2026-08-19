# 🧭 DUOPLAY — PHASE 38 MOBILE NAVIGATION REPORT

## 1. BottomNav Architecture (`BottomNav.tsx`)
- **Key Navigation Destinations**:
  - `🏠 หน้าแรก` (`/`)
  - `🎮 คลังเกม` (`/games`)
  - `👥 เพื่อน` (`/friends`) with real-time pending request badge
  - `🌐 ห้องสด` (`/rooms`)
  - `🏆 อันดับ` (`/leaderboard`)
- **Contextual Hiding**: Automatically hidden during gameplay (`/game/*`) and room lobby (`/lobby/*`) to maximize gameplay surface.
- **Safe Area Padding**: Enforces `pb-safe` for seamless layout on iPhone home indicators.
