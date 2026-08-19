// Error Monitoring & Crash Reporter for DuoPlay
// Captures uncaught exceptions, promise rejections, and chunk loading errors safely

import { analytics } from './analyticsService';

const ERROR_LOGS_KEY = 'duoplay_error_logs';
const MAX_ERROR_LOGS = 20;

export interface ErrorReport {
  message: string;
  source?: string;
  lineno?: number;
  colno?: number;
  stack?: string;
  timestamp: number;
  url: string;
}

class ErrorMonitoringService {
  private isInitialized = false;

  public init(): void {
    if (this.isInitialized || typeof window === 'undefined') return;
    this.isInitialized = true;

    // Listen to global JS uncaught errors
    window.addEventListener('error', (event) => {
      this.captureError({
        message: event.message || 'Unknown error',
        source: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        stack: event.error?.stack,
        timestamp: Date.now(),
        url: window.location.href,
      });
    });

    // Listen to unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason;
      this.captureError({
        message: reason instanceof Error ? reason.message : String(reason || 'Unhandled Promise Rejection'),
        stack: reason instanceof Error ? reason.stack : undefined,
        timestamp: Date.now(),
        url: window.location.href,
      });
    });
  }

  public captureError(report: ErrorReport): void {
    try {
      const raw = localStorage.getItem(ERROR_LOGS_KEY);
      const list = raw ? JSON.parse(raw) : [];
      const updated = [report, ...list].slice(0, MAX_ERROR_LOGS);
      localStorage.setItem(ERROR_LOGS_KEY, JSON.stringify(updated));

      analytics.track('ERROR', {
        errorCode: report.message.substring(0, 100),
      });
    } catch {}

    if (import.meta.env.DEV) {
      console.error('[ErrorMonitoring] Captured:', report);
    }
  }

  public getErrorLogs(): ErrorReport[] {
    try {
      const raw = localStorage.getItem(ERROR_LOGS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}

export const errorMonitoring = new ErrorMonitoringService();
