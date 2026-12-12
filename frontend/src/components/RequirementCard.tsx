'use client';

import {
  AlertCircle,
  Ban,
  CalendarClock,
  CheckCircle2,
  Mail,
  MapPin,
  Repeat,
  Star,
  Tag,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { EventRequirement, Proposal, UserRole } from '@/types/booking';
import { formatCountdown, formatCurrencyINR, formatEventDateTime } from '@/lib/format';
import { AuditTimeline } from './AuditTimeline';

interface RequirementCardProps {
  requirement: EventRequirement;
  role: UserRole;
  busyProposalId: string | null;
  onOpenCancelModal: (requirement: EventRequirement, proposal: Proposal) => void;
  onReassign: (requirementId: string, newProposalId: string) => void;
}

export function RequirementCard({
  requirement,
  role,
  busyProposalId,
  onOpenCancelModal,
  onReassign,
}: RequirementCardProps) {
  const bookedProposal = requirement.proposals.find((p) => p.status === 'BOOKED') || null;
  const activeProposals = requirement.proposals.filter((p) => p.status === 'ACTIVE');
  const inactiveProposals = requirement.proposals.filter(
    (p) => p.status === 'CANCELLED' || p.status === 'REPLACED'
  );

  const countdown = formatCountdown(requirement.eventStartTime);
  const maxSwaps = requirement.guardrails?.maxClientReassignments ?? 2;
  const swapsUsed = requirement.reassignmentCount;
  const capReached = swapsUsed >= maxSwaps;

  const requirementStatusStyles: Record<string, string> = {
    CONFIRMED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    OPEN: 'bg-amber-50 text-amber-800 ring-amber-200',
    COMPLETED: 'bg-slate-100 text-slate-700 ring-slate-300',
  };

  return (
    <section
      id={`req-${requirement._id}`}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      {/* Requirement Header */}
      <div className="border-b border-slate-200 bg-slate-50/60 px-5 py-4 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${
                  requirementStatusStyles[requirement.status] ||
                  'bg-slate-100 text-slate-700 ring-slate-200'
                }`}
              >
                {requirement.status}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-200">
                <Tag className="h-3 w-3 text-indigo-500" />
                {requirement.category}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-200">
                <MapPin className="h-3 w-3 text-rose-500" />
                {requirement.city}
              </span>
            </div>

            <h3 className="mt-2 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              {requirement.title}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Event Start: {formatEventDateTime(requirement.eventStartTime)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Countdown / 24h Cutoff Badge */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                countdown.withinCutoff
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <CalendarClock
                className={`h-4 w-4 ${
                  countdown.withinCutoff ? 'text-rose-600' : 'text-slate-500'
                }`}
              />
              <span>{countdown.label}</span>
              {countdown.withinCutoff && (
                <span className="rounded bg-rose-200/80 px-1.5 py-0.5 text-[10px] font-bold uppercase text-rose-900">
                  &lt; 24h Cutoff
                </span>
              )}
            </div>

            {/* Reassignment Counter */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                capReached
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <Repeat
                className={`h-4 w-4 ${capReached ? 'text-amber-600' : 'text-indigo-500'}`}
              />
              <span>
                Swaps used: <strong>{swapsUsed}</strong> / {maxSwaps}
              </span>
              {capReached && (
                <span className="rounded bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-950">
                  {role === 'ADMIN' ? 'Admin Bypass' : 'Client Cap'}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Body */}
      <div className="p-5 sm:p-6">
        {/* Current Confirmed Professional Section */}
        <div className="mb-6">
          <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            Current Confirmed Professional
          </h4>

          {bookedProposal ? (
            <div className="flex flex-col gap-4 rounded-xl border-2 border-emerald-200 bg-emerald-50/40 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    <CheckCircle2 className="h-3 w-3" />
                    BOOKED
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                    {bookedProposal.rating.toFixed(1)}
                  </span>
                </div>
                <p className="mt-1.5 text-base font-bold text-slate-900">
                  {bookedProposal.professionalName}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {bookedProposal.professionalEmail}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 sm:justify-end">
                <div className="text-left sm:text-right">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                    Confirmed Quote
                  </p>
                  <p className="text-lg font-extrabold text-slate-900">
                    {formatCurrencyINR(bookedProposal.quoteAmount)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenCancelModal(requirement, bookedProposal)}
                  className="inline-flex items-center justify-center rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-700 shadow-2xs transition-colors hover:bg-rose-600 hover:text-white"
                >
                  Cancel Booking
                </button>
              </div>
            </div>
          ) : (
            <div
              role="alert"
              className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="text-sm font-bold">
                    No Active Booking — Action Required
                  </p>
                  <p className="mt-0.5 text-xs text-amber-900/90">
                    The previous booking was cancelled. Choose an <strong>ACTIVE</strong> candidate
                    from the Proposals Pool below to confirm a replacement.
                  </p>
                </div>
              </div>
              <span className="shrink-0 self-start rounded-full bg-amber-200/80 px-2.5 py-1 text-[11px] font-bold uppercase text-amber-950 sm:self-center">
                Awaiting Reassignment
              </span>
            </div>
          )}
        </div>

        {/* Split View: Proposals Pool (Left) & Audit Timeline (Right) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Proposals Pool */}
          <div className="space-y-5 lg:col-span-7">
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Available ACTIVE Proposals ({activeProposals.length})
                </h4>
                {bookedProposal && (
                  <span className="text-[11px] font-medium text-slate-500">
                    Cancel current booking first to unlock reassignment
                  </span>
                )}
              </div>

              {activeProposals.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
                  No remaining ACTIVE proposals available for this requirement.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {activeProposals.map((proposal) => {
                    const isBusy = busyProposalId === proposal._id;
                    const disabledBecauseBooked = Boolean(bookedProposal);
                    const buttonDisabled = disabledBecauseBooked || isBusy;

                    return (
                      <div
                        key={proposal._id}
                        className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700 ring-1 ring-inset ring-indigo-200">
                              ACTIVE
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                              {proposal.rating.toFixed(1)}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                            {proposal.professionalName}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {proposal.professionalEmail}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <span className="text-sm font-bold text-slate-900">
                            {formatCurrencyINR(proposal.quoteAmount)}
                          </span>

                          <div
                            className="group relative"
                            title={
                              disabledBecauseBooked
                                ? 'Cancel the current BOOKED professional first before reassigning'
                                : `Reassign booking to ${proposal.professionalName}`
                            }
                          >
                            <button
                              type="button"
                              disabled={buttonDisabled}
                              onClick={() => onReassign(requirement._id, proposal._id)}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                                disabledBecauseBooked
                                  ? 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400'
                                  : 'bg-indigo-600 text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60'
                              }`}
                            >
                              {disabledBecauseBooked ? (
                                <UserCheck className="h-3.5 w-3.5" />
                              ) : (
                                <UserPlus className="h-3.5 w-3.5" />
                              )}
                              {isBusy ? 'Reassigning...' : 'Book / Reassign'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Visually Separated CANCELLED / REPLACED Proposals */}
            {inactiveProposals.length > 0 && (
              <div>
                <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Ineligible / Historical Proposals ({inactiveProposals.length})
                </h4>
                <div className="space-y-2">
                  {inactiveProposals.map((proposal) => {
                    const isCancelled = proposal.status === 'CANCELLED';
                    return (
                      <div
                        key={proposal._id}
                        className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 opacity-80 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ring-1 ring-inset ${
                                isCancelled
                                  ? 'bg-rose-50 text-rose-700 ring-rose-200'
                                  : 'bg-slate-200/80 text-slate-700 ring-slate-300'
                              }`}
                            >
                              {proposal.status}
                            </span>
                            <span className="text-xs text-slate-400">
                              {formatCurrencyINR(proposal.quoteAmount)}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-sm font-semibold text-slate-600 line-through">
                            {proposal.professionalName}
                          </p>
                          {proposal.cancellationReason && (
                            <p className="mt-0.5 text-xs text-slate-500">
                              <span className="font-semibold">Reason:</span>{' '}
                              {proposal.cancellationReason}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled
                          title={`Cannot re-select a ${proposal.status} proposal (Guardrail 2)`}
                          className="inline-flex shrink-0 cursor-not-allowed items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-400 sm:self-center"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Ineligible
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Immutable Booking Audit Timeline */}
          <div className="lg:col-span-5">
            <AuditTimeline logs={requirement.auditLogs} />
          </div>
        </div>
      </div>
    </section>
  );
}
