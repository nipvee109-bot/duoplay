# 📐 DUOPLAY — PHASE 38 SAFE AREA & VIEWPORT SPECIFICATION

## 1. Viewport Standards
- **Viewport Meta Tag**: `<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />`
- **Safe Area Insets**:
  - `env(safe-area-inset-top)` prevents notch collision in standalone iOS mode.
  - `env(safe-area-inset-bottom)` applied via `pb-safe` prevents bottom home indicator overlay.
- **Dynamic Viewport Height**: Uses responsive flex layouts to handle mobile address bar collapse.
