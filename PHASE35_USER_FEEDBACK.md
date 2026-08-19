# 💬 DUOPLAY — PHASE 35 USER FEEDBACK PIPELINE REPORT

## 1. User Feedback System Architecture (`src/services/feedbackService.ts`)
- **Categories Supported**: `bug`, `gameplay`, `ux`, `performance`, `feature_request`, `other`
- **Metadata Captured (Zero PII)**:
  - `category`
  - `message` (up to 1,000 characters)
  - `gameId` (optional context)
  - `deviceType` (mobile, tablet, desktop)
  - `browser` (Chrome, Safari, Firefox, Edge)
  - `appVersion`
  - `timestamp`
  - `anonymousSessionId`
- **Security & Storage**:
  - Locally stored in `duoplay_user_feedback` (ring buffer of 30 entries).
  - Synchronized to Firebase `/feedback/$feedbackId` with `.read: false` root lock in `database.rules.json`.
