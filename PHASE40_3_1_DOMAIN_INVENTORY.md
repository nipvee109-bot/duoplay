# 📦 DUOPLAY — PHASE 40.3.1 DOMAIN & HOSTING INVENTORY

## 1. Production Hosting & Domain Inventory
- **Custom Domain**: `https://duoplay.app/`
- **Hosting Provider**: Netlify Edge CDN (`netlify.toml` + `public/_redirects`).
- **SPA Fallback Rule**: `/* /index.html 200` configured in both `netlify.toml` and `public/_redirects`.
- **Target Project**: DuoPlay Production Project (Site Settings -> Domain Management).
- **Admin Access Portal**: `https://duoplay.app/admin/login` (Mapped directly in `src/App.tsx`).
- **Admin Dashboard**: `https://duoplay.app/admin` (Protected by Firebase Auth Custom Claims).
