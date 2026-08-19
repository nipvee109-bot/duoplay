# 📜 CHANGELOG — DUOPLAY

## [2.0.0] - 2026-08-16 — Official Production Launch 🚀

### Added
- **64 Production Games**: Full certified roster spanning Couple, Friends, and Group party archetypes.
- **Wave 1 Promoted Games**: `brain-rush`, `who-is-lying`, `beat-tap`, `sketch-and-guess`, `reaction-duel-pro`, `wrong-answer-wins`, `target-rush`.
- **Canary Staging Modules**: `puzzle-relay`, `bluff-master-2`, `code-breaker` isolated under feature flags.
- **Multiplayer Resilience Engine**: Host migration, transition idempotency locks, timestamp-based timer calculations, and watchdog auto-recovery.
- **5-Tier RBAC Operations Center**: Full administrative control panel (`/admin`), automated incident triage, and append-only audit stream.
- **Scale & Load Certification**: Benchmarked up to 500 concurrent users and 100 parallel rooms with 0.00% error rate.
- **PWA & Mobile-First UI**: Touch controls, Prompt typography, QR code room sharing, offline sound synthesizers.

### Changed
- Decoupled top-level service imports to eliminate side effects and improve load performance.
- Upgraded `package.json` version to `2.0.0`.
