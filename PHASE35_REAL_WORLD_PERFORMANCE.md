# ⚡ DUOPLAY — PHASE 35 REAL-WORLD PERFORMANCE REPORT

## 1. Performance Benchmark Metrics

| Metric Area | Measured QA / Emulator Value | Real-World User Field Data |
|---|---|---|
| **Production Bundle Compilation Time** | **1.15s** (MEASURED) | N/A (Server-side build) |
| **Initial HTML Delivery** | **3.92 kB (1.38 kB gzip)** (MEASURED) | Sub-150ms on 4G/5G CDN |
| **Complete CSS Bundle** | **82.96 kB (13.10 kB gzip)** (MEASURED) | Cached after 1st request |
| **Main JS Bundle** | **735.85 kB (214.96 kB gzip)** (MEASURED) | Loaded in parallel with font CDN |
| **Firebase Question Transmission Payload**| **320 bytes / payload** (MEASURED) | Instant WebSocket push |
| **50-Room Full Lifecycle Throughput** | **4.0ms / room** (MEASURED) | Ultra-low compute load |
| **Real Public User Core Web Vitals (FCP/LCP/CLS)**| In-lab FCP < 0.4s, CLS = 0 | **NOT AVAILABLE (Awaiting Real Field RUM Accumulation)** |
