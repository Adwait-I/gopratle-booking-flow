'use client';

import { ArrowRightLeft, CheckCircle2, Lock, XCircle } from 'lucide-react';
import { AuditAction, BookingAuditLog } from '@/types/booking';
import { formatCurrencyINR, formatTimestamp } from '@/lib/format';

interface AuditTimelineProps {
  logs: BookingAuditLog[];
}

const ACTION_CONFIG: Record<
  AuditAction,
  {
    label: string;
    icon: typeof CheckCircle2;
    dotClass: string;
    badgeClass: string;
  }
> = {
  INITIAL_BOOKING: {
    label: 'Initial Booking',
    icon: CheckCircle2,
    dotClass: 'bg-emerald-600 text-white ring-emerald-100',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  },
  CANCELLED: {
    label: 'Booking Cancelled',
    icon: XCircle,
    dotClass: 'bg-rose-600 text-white ring-rose-100',
    badgeClass: 'bg-rose-50 text-rose-700 ring-rose-200',
  },
  REASSIGNED: {
    label: 'Reassigned',
    icon: ArrowRightLeft,
    dotClass: 'bg-indigo-600 text-white ring-indigo-100',
    badgeClass: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  },
};

export function AuditTimeline({ logs }: AuditTimelineProps) {
  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
        <div>
          <h4 className="text-sm font-bold text-slate-900">Booking Audit Timeline</h4>
          <p className="text-[11px] text-slate-500">
            Chronological history ({logs.length} {logs.length === 1 ? 'event' : 'events'})
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
          <Lock className="h-3 w-3" />
          Immutable
        </span>
      </div>

      {logs.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">No audit entries recorded yet.</p>
      ) : (
        <ol className="relative ml-3 space-y-4 border-l-2 border-slate-200 pl-5">
          {logs.map((entry) => {
            const cfg = ACTION_CONFIG[entry.action];
            const Icon = cfg.icon;
            return (
              <li key={entry._id} className="relative">
                <span
                  className={`absolute -left-[29px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full ring-4 ${cfg.dotClass}`}
                >
                  <Icon className="h-3 w-3" />
                </span>
                <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${cfg.badgeClass}`}
                    >
                      {cfg.label}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        entry.performedByRole === 'ADMIN'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {entry.performedByRole}
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">
                      {entry.professionalName}
                    </p>
                    <span className="shrink-0 text-xs font-semibold text-slate-700">
                      {formatCurrencyINR(entry.quoteAmount)}
                    </span>
                  </div>

                  {entry.reason && (
                    <p className="mt-1.5 rounded bg-slate-50 px-2 py-1 text-[11px] text-slate-600">
                      <span className="font-semibold text-slate-700">Note:</span> {entry.reason}
                    </p>
                  )}

                  <p className="mt-1.5 text-[11px] text-slate-400">
                    {formatTimestamp(entry.timestamp)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
