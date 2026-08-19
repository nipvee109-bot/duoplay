# 🌐 DUOPLAY — PHASE 38 OFFLINE & RECONNECTION UX REPORT

## 1. Connection State Lifecycle (`ConnectionBanner.tsx`)
- **`connected`**: Silent normal operation (banner hidden).
- **`connecting`**: Amber top banner with spinning icon — `🟡 กำลังเชื่อมต่อเครือข่ายใหม่... (Reconnecting)`.
- **`disconnected`**: Crimson top banner — `🔴 ออฟไลน์ ไม่มีการเชื่อมต่ออินเทอร์เน็ต (Offline)`.
- **Automatic Resume**: On reconnection, `restoreSession()` recovers active room state seamlessly.
