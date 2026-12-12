'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw, ShieldAlert } from 'lucide-react';
import {
  ApiRequestError,
  cancelBooking,
  fetchRequirements,
  reassignBooking,
  resetDemoData,
} from '@/lib/api';
import { formatCountdown } from '@/lib/format';
import { EventRequirement, Proposal, UserRole } from '@/types/booking';
import { TopControlBar } from './TopControlBar';
import { RequirementCard } from './RequirementCard';
import { CancelBookingModal } from './CancelBookingModal';
import { ToastItem, ToastStack } from './ToastStack';

export function BookingDashboard() {
  const [role, setRole] = useState<UserRole>('CLIENT');
  const [requirements, setRequirements] = useState<EventRequirement[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [isResetting, setIsResetting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastGuardrailBanner, setLastGuardrailBanner] = useState<{
    status: number;
    message: string;
    canSwitchToAdmin: boolean;
  } | null>(null);

  const [busyProposalId, setBusyProposalId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Cancel modal state
  const [cancelTarget, setCancelTarget] = useState<{
    requirement: EventRequirement;
    proposal: Proposal;
  } | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelModalError, setCancelModalError] = useState<string | null>(null);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 6500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const loadData = useCallback(async (activeRole: UserRole) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await fetchRequirements(activeRole);
      setRequirements(data);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to reach the GoPratle backend API.';
      setLoadError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(role);
  }, [loadData, role]);

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    if (nextRole === 'ADMIN') {
      setLastGuardrailBanner(null);
    }
    pushToast({
      variant: 'success',
      title: `Switched to ${nextRole} role`,
      message:
        nextRole === 'ADMIN'
          ? 'x-user-role: ADMIN will be sent on all API requests (overrides enabled).'
          : 'x-user-role: CLIENT will be sent on all API requests (strict guardrails enforced).',
    });
  };

  const handleResetDemo = async () => {
    setIsResetting(true);
    setLastGuardrailBanner(null);
    try {
      const res = await resetDemoData(role);
      setRequirements(res.requirements);
      setSelectedFilter('ALL');
      pushToast({
        variant: 'success',
        httpStatus: 200,
        title: 'Demo Data Reset',
        message: res.message,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to reset demo data.';
      pushToast({
        variant: 'error',
        httpStatus: err instanceof ApiRequestError ? err.status : undefined,
        title: 'Reset Failed',
        message: msg,
      });
    } finally {
      setIsResetting(false);
    }
  };

  const handleOpenCancelModal = (requirement: EventRequirement, proposal: Proposal) => {
    setCancelModalError(null);
    setCancelTarget({ requirement, proposal });
  };

  const handleConfirmCancel = async (reason: string) => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    setCancelModalError(null);

    try {
      const res = await cancelBooking(
        cancelTarget.requirement._id,
        cancelTarget.proposal._id,
        reason,
        role
      );

      setRequirements((prev) =>
        prev.map((req) => (req._id === res.requirement._id ? res.requirement : req))
      );
      setCancelTarget(null);
      setLastGuardrailBanner(null);
      pushToast({
        variant: 'success',
        httpStatus: 200,
        title: 'Booking Cancelled',
        message: res.message,
      });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        const canSwitch = err.status === 403 && role === 'CLIENT';
        setCancelModalError(`HTTP ${err.status}: ${err.message}`);
        setLastGuardrailBanner({
          status: err.status,
          message: err.message,
          canSwitchToAdmin: canSwitch,
        });
        pushToast({
          variant: 'error',
          httpStatus: err.status,
          title: 'Cancellation Blocked by Guardrail',
          message: err.message,
          canSwitchToAdmin: canSwitch,
        });
      } else {
        setCancelModalError('Unexpected network error while cancelling booking.');
      }
    } finally {
      setIsCancelling(false);
    }
  };

  const handleReassign = async (requirementId: string, newProposalId: string) => {
    setBusyProposalId(newProposalId);
    try {
      const res = await reassignBooking(requirementId, newProposalId, role);
      setRequirements((prev) =>
        prev.map((req) => (req._id === res.requirement._id ? res.requirement : req))
      );
      setLastGuardrailBanner(null);
      pushToast({
        variant: 'success',
        httpStatus: 200,
        title: 'Professional Reassigned',
        message: res.message,
      });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        const canSwitch = err.status === 403 && role === 'CLIENT';
        setLastGuardrailBanner({
          status: err.status,
          message: err.message,
          canSwitchToAdmin: canSwitch,
        });
        pushToast({
          variant: 'error',
          httpStatus: err.status,
          title: 'Reassignment Blocked by Guardrail',
          message: err.message,
          canSwitchToAdmin: canSwitch,
        });
      } else {
        pushToast({
          variant: 'error',
          title: 'Network Error',
          message: 'Could not reach backend API to reassign booking.',
        });
      }
    } finally {
      setBusyProposalId(null);
    }
  };

  const visibleRequirements =
    selectedFilter === 'ALL'
      ? requirements
      : requirements.filter((r) => r._id === selectedFilter);

  return (
    <div className="min-h-screen bg-slate-100/70">
      <TopControlBar
        role={role}
        onRoleChange={handleRoleChange}
        onResetDemo={handleResetDemo}
        isResetting={isResetting}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Persistent Inline Guardrail Error Banner (when triggered) */}
        {lastGuardrailBanner && (
          <div
            role="alert"
            className="mb-5 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-950 shadow-xs sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-rose-200/80 px-1.5 py-0.5 font-mono text-xs font-bold text-rose-900">
                    HTTP {lastGuardrailBanner.status}
                  </span>
                  <h2 className="text-sm font-bold">Guardrail Enforcement Notice</h2>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-rose-900">
                  {lastGuardrailBanner.message}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {lastGuardrailBanner.canSwitchToAdmin && role === 'CLIENT' && (
                <button
                  type="button"
                  onClick={() => handleRoleChange('ADMIN')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-amber-600"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Switch to ADMIN
                </button>
              )}
              <button
                type="button"
                onClick={() => setLastGuardrailBanner(null)}
                className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Quick-Jump Requirement Selector Strip */}
        {!isLoading && !loadError && requirements.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedFilter('ALL')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                selectedFilter === 'ALL'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              All Requirements ({requirements.length})
            </button>
            {requirements.map((req) => {
              const countdown = formatCountdown(req.eventStartTime);
              const isSelected = selectedFilter === req._id;
              return (
                <button
                  key={req._id}
                  type="button"
                  onClick={() => setSelectedFilter(req._id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate max-w-[200px]">{req.title}</span>
                  {countdown.withinCutoff && (
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        isSelected
                          ? 'bg-rose-500 text-white'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      &lt;24h
                    </span>
                  )}
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      isSelected
                        ? 'bg-indigo-500 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {req.reassignmentCount}/2
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Loading / Error / Requirement Workspace */}
        {isLoading ? (
          <div className="space-y-6">
            {[1, 2].map((idx) => (
              <div
                key={idx}
                className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div className="h-5 w-48 rounded bg-slate-200" />
                <div className="mt-3 h-7 w-80 rounded bg-slate-200" />
                <div className="mt-6 h-24 rounded-xl bg-slate-100" />
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
            <AlertTriangle className="mx-auto h-10 w-10 text-rose-500" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Unable to Connect to Backend API
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">{loadError}</p>
            <button
              type="button"
              onClick={() => loadData(role)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <RefreshCw className="h-4 w-4" />
              Retry Connection
            </button>
          </div>
        ) : requirements.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="text-base font-bold text-slate-900">No Event Requirements Found</h2>
            <p className="mt-1 text-sm text-slate-600">
              Click &ldquo;Reset Demo Data&rdquo; to seed the 3 sample event requirements.
            </p>
            <button
              type="button"
              onClick={handleResetDemo}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Seed Demo Data
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {visibleRequirements.map((requirement) => (
              <RequirementCard
                key={requirement._id}
                requirement={requirement}
                role={role}
                busyProposalId={busyProposalId}
                onOpenCancelModal={handleOpenCancelModal}
                onReassign={handleReassign}
              />
            ))}
          </div>
        )}
      </main>

      <CancelBookingModal
        isOpen={Boolean(cancelTarget)}
        requirement={cancelTarget?.requirement || null}
        proposal={cancelTarget?.proposal || null}
        role={role}
        isSubmitting={isCancelling}
        errorMessage={cancelModalError}
        onClose={() => {
          if (!isCancelling) {
            setCancelTarget(null);
            setCancelModalError(null);
          }
        }}
        onConfirm={handleConfirmCancel}
      />

      <ToastStack
        toasts={toasts}
        currentRole={role}
        onDismiss={dismissToast}
        onSwitchToAdmin={() => handleRoleChange('ADMIN')}
      />
    </div>
  );
}
