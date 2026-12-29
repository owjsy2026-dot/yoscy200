import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
  detail: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '', detail: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = 'حدث خطأ غير متوقع أثناء تشغيل التطبيق.';
    if (error.message.includes('Quota exceeded')) {
      message = 'تم تجاوز الحد اليومي المجاني لقاعدة البيانات. يتم تجديد الحصة تلقائياً غداً.';
    } else if (error.message.includes('Missing or insufficient permissions')) {
      message = 'لا تملك صلاحية الوصول إلى هذه البيانات. يرجى تسجيل الدخول بحسابك الصحيح.';
    }
    return { hasError: true, message, detail: error.message };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F6F7F9] dark:bg-[#0B0F14] p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
            <div className="w-12 h-12 mx-auto mb-4 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">
              تعذر عرض الصفحة
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              إعادة تحميل الصفحة
            </button>
            {this.state.detail && (
              <details className="mt-5 text-right text-xs text-slate-500 dark:text-slate-400">
                <summary className="cursor-pointer select-none hover:text-slate-700 dark:hover:text-slate-200">
                  تفاصيل فنية
                </summary>
                <pre
                  dir="ltr"
                  className="mt-2 p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B0F14] border border-slate-200 dark:border-slate-800 overflow-x-auto text-[11px] font-mono text-left whitespace-pre-wrap break-all"
                >
                  {this.state.detail}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
