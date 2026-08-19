# 🎨 DUOPLAY — PHASE 32 UX/UI & PLAYER EXPERIENCE AUDIT

## 1. Core Button & Action Contract Audit

| Button / UI Element | Visual Feedback | Disabled Condition | Loading State | Error Recovery Fallback |
|---|---|---|---|---|
| **เริ่มเกม (Start Game)** | Indigo-600 background, scale-98 active press | Disabled if playerCount < minPlayers | Spinner icon + "กำลังเริ่มเกม..." | Stays enabled with helper text if not ready |
| **ส่งคำตอบ (Submit Answer)** | Color fill / checkmark indicator | Disabled after submitted or empty text | "บันทึกคำตอบแล้ว" badge | Allows edit before submit |
| **เปิดเฉลย (Reveal)** | Card flip animation, reveal sound | Disabled until all players submit (or Host overrides) | Flip motion transition | Host can manually reveal if player stalls |
| **รอบถัดไป (Next Round)** | High-contrast indigo button, arrow icon | Disabled during `isTransitioning` | "⏳ กำลังเปลี่ยนรอบ..." | 4.5s watchdog auto-clears + `[🔄 ลองอีกครั้ง]` |
| **จบเกม (Finish Game)** | Amber badge / trophy icon | Disabled during transition | Navigates to `/room/:roomId/result` | Direct result route fallback |
| **เล่นอีกครั้ง (Rematch)** | Emerald-500 button with retry icon | Disabled during rematch creation | Generates fresh `gameSessionId` | Returns to lobby or fresh Round 1 cleanly |
| **วิธีเล่น (How to Play)** | Sticky header button with Help icon | Always accessible | Opens interactive modal explaining rules | Close on backdrop click or close button |

---

## 2. Information Clarity & First-Time Player Experience
- **Clear Turn Ownership**: Active players vs observers are clearly delineated with prominent avatar badges (e.g. `[Name] กำลังแสดงท่าทางใบ้คำ`).
- **Round Context**: Every screen shows `รอบที่ X / Y`, question categories, difficulty badges, and variant pills.
- **Micro-Animations**: Framer Motion spring physics on card reveals, score changes, and floating reaction emojis without UI jitter.
- **Audio Cues**: Web Audio synthesizer provides auditory feedback on correct answers, countdown timer ticks (<= 5s), buzzer, and victory fanfare.
