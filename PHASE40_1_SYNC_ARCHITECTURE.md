# ☁️ DUOPLAY — PHASE 40.1 DATA SYNCHRONIZATION ARCHITECTURE

## 1. Ground Truth & Flow Pattern
```
[ Firebase Realtime Database ] (Single Source of Truth)
            │
    ┌───────┴───────┐
    ▼               ▼
[ Device A ]    [ Device B ]
 (Listener)      (Listener)
    │               │
    ▼               ▼
[ State Store ] [ State Store ]
    │               │
    ▼               ▼
[ Reactive UI ] [ Reactive UI ]
```
- **Idempotent Dispatch**: Realtime events update Zustand stores with deduplication to prevent double-rendering or duplicate toasts.
- **Offline Fallback**: Seamless local storage cache fallback when network connection is interrupted.
