# 🎉 DUOPLAY — PHASE 37 PARTY SYSTEM REPORT

## 1. Party Architecture (`src/services/partyService.ts`)
- **Lifecycle**: `createParty()`, `joinParty(code)`, `leaveParty()`, `kickMember(id)`, `transferOwnership(id)`.
- **Party Codes**: Unique 4-character uppercase codes prefixed with `P-` (e.g. `P-8X4M`).
- **Ownership Authority**:
  - Only the Party Owner can kick members, invite new players, or initiate room transitions.
  - Ownership transfers cleanly to any designated member via `transferOwnership()`.
