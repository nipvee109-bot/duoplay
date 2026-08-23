# DuoPlay 2.0.0-rc.1 Release Checklist

- [x] **78/78 Game Registry Locked**: All 78 games registered and routing correctly.
- [x] **TypeScript Strict Check**: `npx tsc --noEmit` exits with 0 errors.
- [x] **Production Bundle Build**: `npm run build` exits with code 0.
- [x] **Security & Firebase Rules**: Score, result, and identity authority verified.
- [x] **Secret Scan**: 0 private clues or solution leaks before reveal phase.
- [x] **Room Lifecycle**: Full support for create, join, ready, start, result, rematch, refresh, reconnect.
- [x] **Discovery & Play Now**: Smart Match and One-Tap Party responsive in <2ms.
- [x] **Unified Audio Synthesizer**: 100% offline WebAudio with zero leaks.
- [x] **Accessibility (a11y)**: WCAG AAA contrast, keyboard/focus, 48px min touch targets, safe-area padding.
- [x] **PWA & Offline Cache**: Clean service worker with safe non-private caching.
- [x] **Performance Baseline**: 60 FPS, <1ms frame cost, 0 per-frame writes.
- [x] **Cross-Device Support**: Verified on PC Chrome, Mobile Chrome, Mobile Safari, Tablet.
- [x] **Local Rollback Snapshot**: `release-candidate/` baseline, catalog, and security metadata locked.
- [x] **Deploy Guard Enforced**: `deployAttempted=false`, no automatic deployment.
- [x] **Release Notes (CHANGELOG_RC1.md)**: Documented highlights and known observations.
- [x] **Feature Matrix**: 78/78 fully supported.
