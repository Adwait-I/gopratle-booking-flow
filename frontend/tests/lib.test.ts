import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCountdown,
  formatCurrencyINR,
  formatEventDateTime,
  formatTimestamp,
} from '../src/lib/format';
import {
  ApiRequestError,
  cancelBooking,
  fetchRequirements,
  reassignBooking,
  resetDemoData,
} from '../src/lib/api';

test('formatCurrencyINR formats amounts in Indian Rupees without decimals', () => {
  assert.equal(formatCurrencyINR(95000), '₹95,000');
  assert.equal(formatCurrencyINR(240000), '₹2,40,000');
  assert.equal(formatCurrencyINR(0), '₹0');
});

test('formatEventDateTime and formatTimestamp return readable strings', () => {
  const iso = '2026-12-20T14:30:00.000Z';
  const dt = formatEventDateTime(iso);
  const ts = formatTimestamp(iso);
  assert.ok(dt.length > 5);
  assert.ok(ts.length > 5);
});

test('formatCountdown handles past events, <24h cutoff, and >=24h future events', () => {
  const past = new Date(Date.now() - 60_000).toISOString();
  const pastOut = formatCountdown(past);
  assert.equal(pastOut.label, 'Event started');
  assert.equal(pastOut.withinCutoff, true);
  assert.equal(pastOut.hoursRemaining, 0);

  const soon = new Date(Date.now() + 10.5 * 3600 * 1000).toISOString();
  const soonOut = formatCountdown(soon);
  assert.match(soonOut.label, /^Starts in 10h \d+m$/);
  assert.equal(soonOut.withinCutoff, true);

  const later = new Date(Date.now() + 72.5 * 3600 * 1000).toISOString();
  const laterOut = formatCountdown(later);
  assert.match(laterOut.label, /^Starts in 3d \d+h$/);
  assert.equal(laterOut.withinCutoff, false);
});

test('api client sends x-user-role headers and parses responses & guardrail errors', async () => {
  const originalFetch = globalThis.fetch;
  const calls: Array<{ url: string; init?: RequestInit }> = [];

  try {
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      const url = String(input);

      if (url.endsWith('/api/requirements') && (!init?.method || init.method === 'GET')) {
        return new Response(JSON.stringify({ requirements: [{ _id: 'r1', title: 'Mock Event' }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.endsWith('/cancel')) {
        return new Response(
          JSON.stringify({
            error: 'GUARDRAIL_TIME_CUTOFF',
            guardrail: 'TIME_CUTOFF_WINDOW',
            message: 'Blocked within 24h',
          }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.endsWith('/reassign')) {
        return new Response(
          JSON.stringify({
            message: 'Reassigned OK',
            requirement: { _id: 'r1', status: 'CONFIRMED' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.endsWith('/api/seed')) {
        return new Response('Bad Gateway', { status: 502 });
      }

      return new Response('{}', { status: 404 });
    }) as typeof fetch;

    const reqs = await fetchRequirements('CLIENT');
    assert.equal(reqs.length, 1);
    assert.equal((calls[0].init?.headers as Record<string, string>)['x-user-role'], 'CLIENT');

    await assert.rejects(
      cancelBooking('r1', 'p1', 'short reason', 'CLIENT'),
      (err: unknown) =>
        err instanceof ApiRequestError &&
        err.status === 403 &&
        err.code === 'GUARDRAIL_TIME_CUTOFF' &&
        err.guardrail === 'TIME_CUTOFF_WINDOW'
    );

    const reassigned = await reassignBooking('r1', 'p2', 'ADMIN');
    assert.equal(reassigned.message, 'Reassigned OK');
    assert.equal((calls[2].init?.headers as Record<string, string>)['x-user-role'], 'ADMIN');
    assert.equal(calls[2].init?.body, JSON.stringify({ newProposalId: 'p2' }));

    // Non-JSON error response falls back cleanly to HTTP status message
    await assert.rejects(
      resetDemoData('ADMIN'),
      (err: unknown) =>
        err instanceof ApiRequestError &&
        err.status === 502 &&
        err.message === 'Request failed with HTTP 502'
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
