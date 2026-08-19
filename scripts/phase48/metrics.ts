export interface LatencyReport {
  count: number;
  minMs: number;
  maxMs: number;
  avgMs: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  errorCount: number;
  errorRate: number;
  durationMs: number;
  opsPerSec: number;
}

export class MetricsTracker {
  private latencies: number[] = [];
  private errors: number = 0;
  private startTime: number = Date.now();

  record(latencyMs: number, isError: boolean = false) {
    if (isError) {
      this.errors++;
    } else {
      this.latencies.push(Math.max(0, latencyMs));
    }
  }

  getReport(): LatencyReport {
    const totalOps = this.latencies.length + this.errors;
    const durationMs = Math.max(1, Date.now() - this.startTime);
    if (this.latencies.length === 0) {
      return {
        count: totalOps,
        minMs: 0,
        maxMs: 0,
        avgMs: 0,
        p50Ms: 0,
        p95Ms: 0,
        p99Ms: 0,
        errorCount: this.errors,
        errorRate: totalOps > 0 ? (this.errors / totalOps) * 100 : 0,
        durationMs,
        opsPerSec: 0,
      };
    }

    const sorted = [...this.latencies].sort((a, b) => a - b);
    const sum = sorted.reduce((acc, val) => acc + val, 0);
    const avgMs = Number((sum / sorted.length).toFixed(2));
    const minMs = sorted[0];
    const maxMs = sorted[sorted.length - 1];

    const p50Index = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.50));
    const p95Index = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
    const p99Index = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99));

    const p50Ms = sorted[p50Index];
    const p95Ms = sorted[p95Index];
    const p99Ms = sorted[p99Index];

    const errorRate = Number(((this.errors / totalOps) * 100).toFixed(2));
    const opsPerSec = Number(((totalOps / durationMs) * 1000).toFixed(2));

    return {
      count: totalOps,
      minMs,
      maxMs,
      avgMs,
      p50Ms,
      p95Ms,
      p99Ms,
      errorCount: this.errors,
      errorRate,
      durationMs,
      opsPerSec,
    };
  }

  formatReport(label: string): string {
    const r = this.getReport();
    return `[${label}] Total: ${r.count} ops (${r.opsPerSec} ops/sec) | P50: ${r.p50Ms}ms | P95: ${r.p95Ms}ms | P99: ${r.p99Ms}ms | Max: ${r.maxMs}ms | Errors: ${r.errorCount} (${r.errorRate}%)`;
  }
}
