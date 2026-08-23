# DuoPlay 2.0.0-rc.1 Release Candidate Handoff Index

## Release Metadata
- **Version**: `2.0.0-rc.1`
- **Commit**: `HEAD`
- **Release Channel**: `release-candidate`
- **Branch**: `release/rc-1`
- **Status**: `LOCKED (LOCAL ONLY)`

## Artifacts Manifest
- [baseline.json](file:///c:/Users/fix/.gemini/antigravity/scratch/duoplay/release-candidate/baseline.json): Baseline system configuration and version lock.
- [build-info.json](file:///c:/Users/fix/.gemini/antigravity/scratch/duoplay/release-candidate/build-info.json): Build artifact checksums and bundle stats.
- [game-catalog.json](file:///c:/Users/fix/.gemini/antigravity/scratch/duoplay/release-candidate/game-catalog.json): Catalog of all 78 registered games and metadata.
- [regression.json](file:///c:/Users/fix/.gemini/antigravity/scratch/duoplay/release-candidate/regression.json): Full 78-game regression certification results.
- [security.json](file:///c:/Users/fix/.gemini/antigravity/scratch/duoplay/release-candidate/security.json): Security audit results, secret isolation status.
- [performance.json](file:///c:/Users/fix/.gemini/antigravity/scratch/duoplay/release-candidate/performance.json): Frame rate, memory, and latency metrics baseline.
- [device.json](file:///c:/Users/fix/.gemini/antigravity/scratch/duoplay/release-candidate/device.json): Multi-device test results across PC, Mobile, and Tablet.
- [known-observations.md](file:///c:/Users/fix/.gemini/antigravity/scratch/duoplay/release-candidate/known-observations.md): Observations for live monitoring.
- [release-checklist.md](file:///c:/Users/fix/.gemini/antigravity/scratch/duoplay/release-candidate/release-checklist.md): 16-point sign-off verification checklist.
- [HANDOFF_CHECKLIST.md](file:///c:/Users/fix/.gemini/antigravity/scratch/duoplay/release-candidate/HANDOFF_CHECKLIST.md): Final handoff checklist.
- [CHANGELOG_RC1.md](file:///c:/Users/fix/.gemini/antigravity/scratch/duoplay/CHANGELOG_RC1.md): User-facing release notes.

## Restore & Rollback Procedure
To restore or verify this baseline:
```bash
npm run release:verify
```
