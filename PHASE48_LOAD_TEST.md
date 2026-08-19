# ⚡ DUOPLAY — PHASE 48 CONCURRENT LOAD BENCHMARKS

## 1. Measured Benchmarks by Concurrency Level

| Level | Users | Active Rooms | Operations | Throughput | P50 Latency | P95 Latency | P99 Latency | Max Latency | Errors | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| **Level 1** | 10 | 2 | 38 | 7,600 ops/s | 1ms | 1ms | 1ms | 1ms | 0 (0.00%) | ✅ PASS |
| **Level 2** | 25 | 6 | 114 | 10,363 ops/s | 1ms | 3ms | 3ms | 4ms | 0 (0.00%) | ✅ PASS |
| **Level 3** | 50 | 12 | 228 | 7,862 ops/s | 2ms | 7ms | 8ms | 8ms | 0 (0.00%) | ✅ PASS |
| **Level 4** | 100 | 25 | 400 | 5,194 ops/s | 6ms | 17ms | 19ms | 20ms | 0 (0.00%) | ✅ PASS |
| **Level 5** | 250 | 62 | 1,178 | 1,918 ops/s | 54ms | 157ms | 178ms | 183ms | 0 (0.00%) | ✅ PASS |
| **Level 6** | 500 | 125 | 2,000 | 1,122 ops/s | 138ms | 416ms | 475ms | 488ms | 0 (0.00%) | ✅ PASS |

## 2. Summary
- All 6 concurrency levels passed with **0.00% error rate**.
- Up to 250 concurrent users: P99 remains $< 180\text{ms}$.
- At 500 concurrent users: P99 is $475\text{ms}$ with zero dropped state updates.
