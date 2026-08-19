# ⚙️ DUOPLAY — PHASE 54 BACKUP CONFIGURATION & RUNBOOK

## 1. Manual Backup Procedure (Console Runbook)
1. Open [Firebase Console Database View](https://console.firebase.google.com/project/time-banana/database).
2. Click the three-dots menu ($\vdots$) at the top right of the data viewer.
3. Select **Export JSON**.
4. Save the generated `.json` snapshot with naming convention `rtdb_time-banana_YYYYMMDD_HHMM.json`.

## 2. Automated Scheduled Backup Setup Guide (GCP Console)
1. Open Google Cloud Storage in project `time-banana` (`82280072435`).
2. Enable Automated Database Backups under **Firebase RTDB > Backups tab** (Blaze plan feature).
3. Target bucket: `gs://time-banana-rtdb-backups`.
