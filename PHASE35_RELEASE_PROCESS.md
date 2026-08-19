# 🚀 DUOPLAY — PHASE 35 SAFE PRODUCTION RELEASE & HOTFIX PIPELINE

## 1. Hotfix Release Protocol
All production updates must follow the 8-step quality gate before being released to public users:

```
[1. Local Isolation & Minimal Target Fix]
  ↓
[2. Run Targeted Unit & Integration Test]
  ↓
[3. Run 57-Game Regression Suite (`npm run test:real-round-transitions`)]
  ↓
[4. Run Master Test Runner (`npm test`)]
  ↓
[5. Compile Production Bundle (`npm run build`)]
  ↓
[6. Verify Build Output & TypeScript Health (`tsc -b` 0 errors)]
  ↓
[7. Deploy Production Immutable Bundle (Netlify / Hosting)]
  ↓
[8. Conduct Post-Deploy Smoke Test & Monitor Logs]
```

---

## 2. Prohibited Release Actions
- **No Direct Live Hot-Patching**: Never bypass `npm run build` or `npm test`.
- **No Unversioned Database Rule Changes**: Never modify Firebase Realtime Database rules without committing to `database.rules.json` and running security tests.
- **No Breaking Schema Changes**: Preserve backward compatibility on room payloads so existing active rooms do not crash during mid-game deploys.
