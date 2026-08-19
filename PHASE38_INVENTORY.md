# 📦 DUOPLAY — PHASE 38 PWA & MOBILE INVENTORY

## 1. Mobile & PWA Technology Stack Inventory
- **Web App Manifest**: `public/manifest.webmanifest` (`display: standalone`, `theme_color: #4f46e5`, icons 192x192 & 512x512).
- **Service Worker Engine**: `public/sw.js` (static app shell cache, explicitly bypassing Firebase RTDB).
- **Install Prompt UI**: `src/components/layout/PWAInstallPrompt.tsx` (Non-intrusive native prompt trigger).
- **Mobile Navigation Bar**: `src/components/layout/BottomNav.tsx` (Home, Games, Friends, Rooms, Leaderboard with live badge).
- **Offline & Reconnect Banner**: `src/components/layout/ConnectionBanner.tsx` (real-time connection state).
- **Safe Area & Viewport**: `viewport-fit=cover`, `pb-safe`, and dynamic viewport units across all layouts.
