'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { EventRequirement, Proposal, UserRole } from '@/types/booking';
import { formatCurrencyINR } from '@/lib/format';

interface CancelBookingModalProps {
  isOpen: boolean;
  requirement: EventRequirement | null;
  proposal: Proposal | null;
  role: UserRole;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}

export function CancelBookingModal({
  isOpen,
  requirement,
  proposal,
  role,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirm,
}: CancelBookingModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      setReason('');
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current && !isSubmitting) {
      onClose();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onConfirm(reason);
  };

  const trimmedLen = reason.trim().length;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        if (isSubmitting) {
          e.preventDefault();
          return;
        }
        onClose();
      }}
      onClick={handleBackdropClick}
      aria-labelledby="cancel-booking-title"
      className="m-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-900/50 backdrop:backdrop-blur-xs"
    >
      {requirement && proposal && (
        <form onSubmit={handleSubmit} className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
                Cancel Confirmed Booking
              </span>
              <h2
                id="cancel-booking-title"
                className="mt-2 text-lg font-bold text-slate-900"
              >
                {requirement.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Close modal"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-medium text-slate-500">Currently Booked Professional</p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">
                {proposal.professionalName}
              </p>
              <span className="text-sm font-bold text-slate-900">
                {formatCurrencyINR(proposal.quoteAmount)}
              </span>
            </div>
          </div>

          {requirement.guardrails.withinCutoffWindow && (
            <div
              className={`mt-3 flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                role === 'ADMIN'
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                {role === 'ADMIN' ? (
                  <>
                    <strong>24h Cutoff Override:</strong> Event starts in under 24 hours.
                    Proceeding as <strong>ADMIN</strong> will override the client cutoff guardrail.
                  </>
                ) : (
                  <>
                    <strong>24h Cutoff Warning:</strong> Event starts in{' '}
                    {Math.max(0, requirement.guardrails.hoursUntilEvent).toFixed(1)} hours.
                    Submitting as <strong>CLIENT</strong> will be blocked by the backend with HTTP 403.
                  </>
                )}
              </div>
            </div>
          )}

          <div className="mt-4">
            <div className="flex items-center justify-between">
              <label
                htmlFor="cancellation-reason"
                className="block text-sm font-semibold text-slate-800"
              >
                Cancellation Reason <span className="text-rose-600">*</span>
              </label>
              <span
                className={`text-xs font-medium ${
                  trimmedLen >= 5 ? 'text-emerald-600' : 'text-slate-400'
                }`}
              >
                {trimmedLen} / 5 min chars
              </span>
            </div>
            <textarea
              id="cancellation-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why this booking is being cancelled (e.g., vendor unavailable, scope changed)..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <p className="mt-1 text-xs text-slate-500">
              Guardrail 1 requires at least 5 characters. Submitting fewer triggers a backend HTTP 400 error.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-900"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Keep Booking
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Cancelling...' : 'Confirm Cancellation'}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
