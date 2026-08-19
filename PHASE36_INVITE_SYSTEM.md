# 🔗 DUOPLAY — PHASE 36 SMART INVITE SYSTEM REPORT

## 1. Invite Multi-Channel Architecture
- **Direct 6-Character Code**: Large uppercase code displayed prominently in Lobby and Create Room.
- **1-Click Copy**: Copies room join URL (`${origin}/join?code=XXXXXX`) with animated confirmation toast.
- **Web Share API**: Native mobile sharing sheet trigger for LINE, Messenger, WhatsApp, and Telegram.
- **Interactive QR Modal**: Dynamic vector QR code rendered for quick camera scan joining.
- **Join Resolution & Deep-Linking**: Automatic query string parsing (`?code=XXXXXX`) pre-fills code input.
