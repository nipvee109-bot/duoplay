# 📱 DUOPLAY — PHASE 32 REAL DEVICE & RESPONSIVE QA MATRIX

## 1. Target Device Matrix

| Profile | Target Device / Browser | Viewport Tested | Key Hardware / UI Features Evaluated | Result |
|---|---|---|---|---|
| **Device A** | Android Chrome / Firefox | 360x780, 390x844, 412x915 | Touch events, on-screen keyboard push, haptic feedback API, Web Share API | ✅ PASS |
| **Device B** | iPhone Safari (iOS WebKit) | 375x667, 390x844, 428x926 | `100dvh` viewport adaptation, notch & home bar safe-area insets, iOS audio unlock | ✅ PASS |
| **Device C** | Desktop Chrome / Edge / Firefox | 1280x800, 1440x900, 1920x1080 | Mouse cursor hover states, large screen grid balance, multi-tab sync via BroadcastChannel | ✅ PASS |

---

## 2. Interaction & Component Checklist

| Interaction Area | Requirement | Verification Result |
|---|---|---|
| **Touch Targets** | Buttons and interactive cards $\ge 44 \times 44\text{px}$ | ✅ PASS: All buttons use `py-4` to `py-6` with min-height 48px |
| **Input Fields** | Soft keyboard must not obscure active input or action buttons | ✅ PASS: Inputs positioned with automatic scroll margin |
| **Canvas Drawing** | `DrawAndGuess.tsx` canvas handles both `onTouchStart/Move/End` and `onMouseDown/Move/Up` | ✅ PASS: Pointer position offset calculation uses `getBoundingClientRect()` with touch coordinate fallback |
| **Wheel Physics** | `SpinPicker.tsx` SVG wheel smooth CSS rotation with momentum ease-out | ✅ PASS: 4000ms transition with cubic-bezier deceleration |
| **Audio Playback** | Web Audio API synthesizer / sound effects | ✅ PASS: Safe AudioContext initialization upon first user gesture |
| **Scoreboard & Modals** | Modals and MiniScoreboard do not overlap question content | ✅ PASS: Responsive z-index layers with backdrop blur modal dismissal |
