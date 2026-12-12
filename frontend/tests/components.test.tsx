import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TopControlBar } from '../src/components/TopControlBar';
import { ToastStack } from '../src/components/ToastStack';
import { CancelBookingModal } from '../src/components/CancelBookingModal';
import { AuditTimeline } from '../src/components/AuditTimeline';
import { RequirementCard } from '../src/components/RequirementCard';
import { BookingDashboard } from '../src/components/BookingDashboard';
import HomePage from '../src/app/page';
import { EventRequirement } from '../src/types/booking';

const sampleRequirementConfirmed: EventRequirement = {
  _id: 'req-1',
  title: 'Corporate Annual Gala Live Band',
  category: 'Entertainment',
  city: 'Bengaluru',
  eventStartTime: new Date(Date.now() + 10 * 3600 * 1000).toISOString(),
  status: 'CONFIRMED',
  reassignmentCount: 1,
  proposals: [
    {
      _id: 'p-booked',
      requirementId: 'req-1',
      professionalName: 'The Echo Collective',
      professionalEmail: 'bookings@echocollective.in',
      rating: 4.9,
      quoteAmount: 125000,
      status: 'BOOKED',
      cancellationReason: null,
    },
    {
      _id: 'p-active',
      requirementId: 'req-1',
      professionalName: 'Indie Pulse Quartet',
      professionalEmail: 'hello@indiepulse.in',
      rating: 4.7,
      quoteAmount: 110000,
      status: 'ACTIVE',
      cancellationReason: null,
    },
    {
      _id: 'p-cancelled',
      requirementId: 'req-1',
      professionalName: 'Old Acoustic Band',
      professionalEmail: 'old@band.in',
      rating: 4.3,
      quoteAmount: 90000,
      status: 'CANCELLED',
      cancellationReason: 'Equipment mismatch',
    },
  ],
  auditLogs: [
    {
      _id: 'log-1',
      requirementId: 'req-1',
      action: 'INITIAL_BOOKING',
      proposalId: 'p-cancelled',
      previousProposalId: null,
      professionalName: 'Old Acoustic Band',
      quoteAmount: 90000,
      reason: 'Initial booking confirmed',
      performedByRole: 'CLIENT',
      timestamp: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      _id: 'log-2',
      requirementId: 'req-1',
      action: 'CANCELLED',
      proposalId: 'p-cancelled',
      previousProposalId: null,
      professionalName: 'Old Acoustic Band',
      quoteAmount: 90000,
      reason: 'Equipment mismatch',
      performedByRole: 'CLIENT',
      timestamp: new Date(Date.now() - 43200000).toISOString(),
    },
    {
      _id: 'log-3',
      requirementId: 'req-1',
      action: 'REASSIGNED',
      proposalId: 'p-booked',
      previousProposalId: 'p-cancelled',
      professionalName: 'The Echo Collective',
      quoteAmount: 125000,
      reason: 'Reassigned from Old Acoustic Band',
      performedByRole: 'ADMIN',
      timestamp: new Date().toISOString(),
    },
  ],
  guardrails: {
    maxClientReassignments: 2,
    cutoffHours: 24,
    hoursUntilEvent: 10,
    withinCutoffWindow: true,
    clientCapReached: false,
  },
};

test('TopControlBar renders role toggle, reset button, and active guardrail banner', () => {
  const clientHtml = renderToStaticMarkup(
    React.createElement(TopControlBar, {
      role: 'CLIENT',
      onRoleChange: () => {},
      onResetDemo: () => {},
      isResetting: false,
    })
  );
  assert.match(clientHtml, /GoPratle/);
  assert.match(clientHtml, /CLIENT/);
  assert.match(clientHtml, /ADMIN/);
  assert.match(clientHtml, /Reset Demo Data/);
  assert.match(clientHtml, /x-user-role: CLIENT/);

  const adminHtml = renderToStaticMarkup(
    React.createElement(TopControlBar, {
      role: 'ADMIN',
      onRoleChange: () => {},
      onResetDemo: () => {},
      isResetting: true,
    })
  );
  assert.match(adminHtml, /ADMIN Override Active/);
  assert.match(adminHtml, /Resetting\.\.\./);
});

test('ToastStack renders HTTP status and Switch to ADMIN button on 403 for CLIENT', () => {
  const html = renderToStaticMarkup(
    React.createElement(ToastStack, {
      toasts: [
        {
          id: 't1',
          variant: 'error',
          httpStatus: 403,
          title: 'Blocked by Guardrail',
          message: 'Within 24h cutoff',
          canSwitchToAdmin: true,
        },
      ],
      currentRole: 'CLIENT',
      onDismiss: () => {},
      onSwitchToAdmin: () => {},
    })
  );
  assert.match(html, /HTTP 403/);
  assert.match(html, /Switch to ADMIN Override/);
});

test('AuditTimeline renders immutable badge and chronological events', () => {
  const html = renderToStaticMarkup(
    React.createElement(AuditTimeline, { logs: sampleRequirementConfirmed.auditLogs })
  );
  assert.match(html, /Immutable/);
  assert.match(html, /Initial Booking/);
  assert.match(html, /Booking Cancelled/);
  assert.match(html, /Reassigned/);
  assert.match(html, /Equipment mismatch/);
});

test('RequirementCard renders CONFIRMED state, cutoff badge, disabled Book/Reassign, and OPEN alert state', () => {
  const confirmedHtml = renderToStaticMarkup(
    React.createElement(RequirementCard, {
      requirement: sampleRequirementConfirmed,
      role: 'CLIENT',
      busyProposalId: null,
      onOpenCancelModal: () => {},
      onReassign: () => {},
    })
  );
  assert.match(confirmedHtml, /Corporate Annual Gala Live Band/);
  assert.match(confirmedHtml, /&lt; 24h Cutoff/);
  assert.match(confirmedHtml, /Swaps used:.*1.*\/ 2/);
  assert.match(confirmedHtml, /The Echo Collective/);
  assert.match(confirmedHtml, /Cancel Booking/);
  assert.match(confirmedHtml, /line-through/);
  assert.match(confirmedHtml, /Ineligible/);

  const openRequirement: EventRequirement = {
    ...sampleRequirementConfirmed,
    status: 'OPEN',
    reassignmentCount: 2,
    proposals: sampleRequirementConfirmed.proposals.map((p) =>
      p.status === 'BOOKED' ? { ...p, status: 'CANCELLED', cancellationReason: 'Swapped' } : p
    ),
    guardrails: {
      ...sampleRequirementConfirmed.guardrails,
      clientCapReached: true,
    },
  };

  const openHtml = renderToStaticMarkup(
    React.createElement(RequirementCard, {
      requirement: openRequirement,
      role: 'CLIENT',
      busyProposalId: null,
      onOpenCancelModal: () => {},
      onReassign: () => {},
    })
  );
  assert.match(openHtml, /No Active Booking — Action Required/);
  assert.match(openHtml, /Awaiting Reassignment/);
  assert.match(openHtml, /Client Cap/);
});

test('CancelBookingModal renders warning and inline error message', () => {
  const html = renderToStaticMarkup(
    React.createElement(CancelBookingModal, {
      isOpen: true,
      requirement: sampleRequirementConfirmed,
      proposal: sampleRequirementConfirmed.proposals[0],
      role: 'CLIENT',
      isSubmitting: false,
      errorMessage: 'HTTP 400: Reason too short',
      onClose: () => {},
      onConfirm: async () => {},
    })
  );
  assert.match(html, /Cancel Confirmed Booking/);
  assert.match(html, /24h Cutoff Warning/);
  assert.match(html, /HTTP 400: Reason too short/);
});

test('BookingDashboard and HomePage render initial shell without crashing', () => {
  const dashHtml = renderToStaticMarkup(React.createElement(BookingDashboard));
  const pageHtml = renderToStaticMarkup(React.createElement(HomePage));
  assert.match(dashHtml, /GoPratle/);
  assert.match(pageHtml, /GoPratle/);
});
