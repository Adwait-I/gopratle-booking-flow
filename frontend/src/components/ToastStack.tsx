'use client';

import { AlertTriangle, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { UserRole } from '@/types/booking';

export interface ToastItem {
  id: string;
  variant: 'success' | 'error';
  httpStatus?: number;
  title: string;
  message: string;
  canSwitchToAdmin?: boolean;
}

interface ToastStackProps {
  toasts: ToastItem[];
  currentRole: UserRole;
  onDismiss: (id: string) => void;
  onSwitchToAdmin: () => void;
}

export function ToastStack({
  toasts,
  currentRole,
  onDismiss,
  onSwitchToAdmin,
}: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-md flex-col gap-2.5 px-4 sm:bottom-6 sm:right-6 sm:px-0"
    >
      {toasts.map((toast) => {
        const isError = toast.variant === 'error';
        return (
          <div
            key={toast.id}
            role={isError ? 'alert' : 'status'}
            className={`pointer-events-auto rounded-xl border p-4 shadow-lg transition-all ${
              isError
                ? 'border-rose-200 bg-rose-50 text-rose-950'
                : 'border-emerald-200 bg-emerald-50 text-emerald-950'
            }`}
          >
            <div className="flex items-start gap-3">
              {isError ? (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {toast.httpStatus && (
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                        isError
                          ? 'bg-rose-200/80 text-rose-900'
                          : 'bg-emerald-200/80 text-emerald-900'
                      }`}
                    >
                      HTTP {toast.httpStatus}
                    </span>
                  )}
                  <p className="text-sm font-semibold">{toast.title}</p>
                </div>
                <p className="mt-1 text-xs leading-relaxed opacity-90">{toast.message}</p>
                {toast.canSwitchToAdmin && currentRole === 'CLIENT' && (
                  <button
                    type="button"
                    onClick={() => {
                      onSwitchToAdmin();
                      onDismiss(toast.id);
                    }}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white shadow-sm hover:bg-amber-600"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Switch to ADMIN Override
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="rounded-md p-1 opacity-60 transition-opacity hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
