# DuoPlay Project

## Features Completed
1. **Project Setup**: Vite + React 18 + TS + Tailwind + Custom Theme.
2. **UI Components**: Button, Card, Badge, Input, Modal, Avatar, Toast, Timer, ProgressBar.
3. **Layout**: Navbar, BottomNav (mobile), App Layout.
4. **Local Multiplayer Engine**: `LocalRoomService` using `BroadcastChannel` and `localStorage` to allow playing across multiple browser tabs locally without Firebase.
5. **State Management**: Zustand stores for rooms and toasts.
6. **Pages**: Home, CreateRoom, JoinRoom, Lobby, GameResult.
7. **Games**: 
   - `GuessMyAnswer` fully implemented end-to-end.

## How to Run
1. `cd C:\Users\fix\.gemini\antigravity\scratch\duoplay`
2. `npm install`
3. `npm run dev`
4. Open two browser tabs side-by-side to test multiplayer functionality without needing Firebase.

## Firebase Integration (Optional)
To use Firebase, add your variables to `.env` (copy from `.env.example`). The service layer is designed to swap out `LocalRoomService` for `FirebaseRoomService` automatically when variables are present.
