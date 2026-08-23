import React, { Component, ErrorInfo, ReactNode } from 'react';
import { errorMonitoring } from '../../services/errorMonitoring';
import { Button } from '../ui/Button';
import { RotateCcw, Home, AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    const route = typeof window !== 'undefined' ? window.location.pathname : '';
    console.error(`[GLOBAL_RESULT_ERROR]
message=${error.message}
name=${error.name}
stack=${error.stack || errorInfo.componentStack}
component=ErrorBoundary
route=${route}
timestamp=${Date.now()}`);

    console.error(`[GLOBAL_ERROR_BOUNDARY]
route=${route}
component=ErrorBoundary
error=${error.message}
stack=${error.stack || errorInfo.componentStack}`);

    errorMonitoring.captureError({
      message: error.message,
      stack: errorInfo.componentStack || error.stack,
      timestamp: Date.now(),
      url: typeof window !== 'undefined' ? window.location.href : '',
    });
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center border border-slate-100 shadow-xl">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-3xl flex items-center justify-center mx-auto mb-4 text-2xl shadow-inner">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <h2 className="text-xl font-black text-slate-900 mb-2">เกิดข้อผิดพลาดชั่วคราว</h2>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              ขออภัยในความไม่สะดวก ระบบได้บันทึกข้อผิดพลาดเพื่อนำไปปรับปรุงแล้ว กรุณาลองโหลดใหม่อีกครั้ง
            </p>

            <div className="flex flex-col gap-2.5">
              <Button onClick={this.handleReload} size="lg" className="w-full font-bold py-4 text-xs cursor-pointer">
                <RotateCcw className="w-4 h-4 mr-1.5" /> โหลดหน้าใหม่อีกครั้ง
              </Button>
              <Button onClick={this.handleGoHome} variant="outline" size="lg" className="w-full font-bold py-4 text-xs cursor-pointer">
                <Home className="w-4 h-4 mr-1.5" /> กลับหน้าแรก
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
export default ErrorBoundary;
