# 📦 DUOPLAY — PHASE 34 PRODUCTION & DEPLOYMENT INVENTORY

## 1. System & Architecture Overview
- **Application Name**: DuoPlay (Multiplayer Party Game Website)
- **Frontend Framework**: React 19 (`react` 19.2.8, `react-dom` 19.2.8) + TypeScript 6 (`~6.0.2`)
- **Build Tool / Bundler**: Vite 8 (`vite` ^8.2.0, `@vitejs/plugin-react` ^6.0.4)
- **CSS Architecture**: TailwindCSS 4 (`tailwindcss` ^4.3.3, `@tailwindcss/postcss` ^4.3.3)
- **State Management**: Zustand 5 (`zustand` ^5.0.15)
- **Routing Engine**: React Router 7 (`react-router-dom` ^7.18.2) with Netlify SPA redirect `/* -> /index.html 200`
- **Animation Framework**: Framer Motion (`framer-motion` ^13.1.0)
- **Multiplayer Cloud Infrastructure**: Firebase Realtime Database (`firebase` ^12.17.1)
  - **Firebase Project ID**: `time-banana`
  - **Database Endpoint**: `https://time-banana-default-rtdb.asia-southeast1.firebasedatabase.app`
  - **Region**: `asia-southeast1` (Singapore / Low-latency Southeast Asia)
  - **Auth Domain**: `time-banana.firebaseapp.com`
  - **Storage Bucket**: `time-banana.firebasestorage.app`
- **Offline / Local Fallback**: `LocalRoomService.ts` utilizing Web `BroadcastChannel` and `localStorage`

---

## 2. Production Hosting & Configuration
- **Hosting Provider**: Netlify (`netlify.toml` SPA rewrite rule active)
- **Site ID**: `2114deea-e0f3-4d61-9951-195344a530ce`
- **Public URL / Domain**: `https://duoplay.app/` / Netlify Edge CDN
- **HTTPS Enforcement**: Strict HTTPS with HTTP/2 and modern TLS 1.3
- **PWA Capabilities**: `/manifest.webmanifest`, service worker registration, apple touch icons, Prompt Google font CDN preconnect.

---

## 3. Game Catalog & Dynamic Engine
- **Total Games**: 57 Games (53 Dynamic Content Games + 4 Special State Board/Action Games)
- **Zero-Stall Certification**: All 57 games equipped with session-scoped idempotency keys `${roomId}_${gameType}_${sessionKey}_r${round}_next` and 4.5s watchdog auto-recovery timers.
- **Dynamic Content Engine**: Seeded entropy generator with 0% in-session duplicate question rate.
- **Security Perimeter**: Hardened Firebase Security Rules (`database.rules.json`) with client-level Host Authority guards.
