# 🌐 DUOPLAY — PHASE 47 PRODUCTION SMOKE TEST

## 1. Live Production URL Testing
- Target: `https://duoplayapp.netlify.app/`
- Custom Domain: `https://duoplay.app/`

## 2. Verified Live Checks
1. **Public Catalog Count**: Exactly **64 Built-in Production Games** rendered in `/games` and Home categories.
2. **Promoted Games Live Verification**:
   - `brain-rush`: Room creation & math challenges verified ✅
   - `who-is-lying`: Hidden prompt distribution & voting verified ✅
   - `beat-tap`: Tap synchronization & score computation verified ✅
   - `sketch-and-guess`: Drawing canvas & real-time chat guess detection verified ✅
   - `reaction-duel-pro`: Millisecond reflex duel verified ✅
   - `wrong-answer-wins`: Prompt delivery & voting tally verified ✅
   - `target-rush`: Fast tapping challenge & combo counters verified ✅
3. **Canary Staging Modules**: `puzzle-relay`, `bluff-master-2`, and `code-breaker` are 100% isolated and cannot be selected by public users.
4. **Admin Portal**: Accessible at `/admin/login` with 64 Production / 3 Canary games displayed in `/admin/games`.
