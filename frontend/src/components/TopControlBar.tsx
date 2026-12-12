'use client';

import {
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Clock,
  Repeat,
  FileWarning,
  Sparkles,
} from 'lucide-react';
import { UserRole } from '@/types/booking';

interface TopControlBarProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  onResetDemo: () => void;
  isResetting: boolean;
}

export function TopControlBar({
  role,
  onRoleChange,
  onResetDemo,
  isResetting,
}: TopControlBarProps) {
  const isAdmin = role === 'ADMIN';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Row: Brand, Role Toggle, Reset Button */}
        <div className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                  GoPratle
                </h1>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
                  Booking & Reassignment
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Proposal-based vendor booking with strict guardrails & immutable audit trail
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Role Switcher Segmented Control */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-500">Active Role:</span>
              <div
                role="group"
                aria-label="Simulate user role"
                className="inline-flex rounded-lg bg-slate-100 p-1 ring-1 ring-inset ring-slate-200"
              >
                <button
                  type="button"
                  onClick={() => onRoleChange('CLIENT')}
                  aria-pressed={role === 'CLIENT'}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                    role === 'CLIENT'
                      ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                  CLIENT
                </button>
                <button
                  type="button"
                  onClick={() => onRoleChange('ADMIN')}
                  aria-pressed={role === 'ADMIN'}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                    role === 'ADMIN'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  ADMIN
                </button>
              </div>
            </div>

            {/* Reset Demo Data Button */}
            <button
              type="button"
              onClick={onResetDemo}
              disabled={isResetting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RotateCcw className={`h-3.5 w-3.5 ${isResetting ? 'animate-spin' : ''}`} />
              {isResetting ? 'Resetting...' : 'Reset Demo Data'}
            </button>
          </div>
        </div>

        {/* Guardrail Policy Banner */}
        <div
          className={`mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2 text-xs ${
            isAdmin
              ? 'border-amber-200 bg-amber-50/90 text-amber-950'
              : 'border-slate-200 bg-slate-50 text-slate-700'
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-semibold text-slate-900">Active Guardrails:</span>
            <span className="inline-flex items-center gap-1">
              <Repeat className="h-3.5 w-3.5 text-indigo-600" />
              Max <strong>2 client swaps</strong> per requirement
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-rose-600" />
              <strong>24h pre-event cutoff</strong> (blocks client cancel/reassign)
            </span>
            <span className="inline-flex items-center gap-1">
              <FileWarning className="h-3.5 w-3.5 text-amber-600" />
              Mandatory cancellation reason (min 5 chars)
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-medium">
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                isAdmin ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
            {isAdmin ? (
              <span className="text-amber-800">
                ADMIN Override Active (<code className="font-mono">x-user-role: ADMIN</code>) — bypasses cap & 24h cutoff
              </span>
            ) : (
              <span className="text-slate-600">
                Client Self-Serve (<code className="font-mono">x-user-role: CLIENT</code>) — all guardrails enforced
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
