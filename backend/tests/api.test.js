const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const { createApp } = require('../src/app');
const { connectDB } = require('../src/config/db');
const { seedDatabase } = require('../src/services/seedService');
const EventRequirement = require('../src/models/EventRequirement');
const BookingAuditLog = require('../src/models/BookingAuditLog');

let server;
let baseUrl;

test.before(async () => {
  await connectDB(process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/gopratle_test_api');
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test.beforeEach(async () => {
  await seedDatabase();
});

async function api(path, { method = 'GET', role = 'CLIENT', body } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(role ? { 'x-user-role': role } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('GET /api/health and POST /api/seed work cleanly', async () => {
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');

  const seeded = await api('/api/seed', { method: 'POST', role: 'ADMIN' });
  assert.equal(seeded.status, 200);
  assert.equal(seeded.data.requirements.length, 3);
});

test('Invalid role header returns 400 and omitted role defaults to CLIENT', async () => {
  const badRole = await api('/api/requirements', { role: 'GUEST' });
  assert.equal(badRole.status, 400);
  assert.equal(badRole.data.error, 'INVALID_ROLE');

  const list = await api('/api/requirements', { role: null });
  assert.equal(list.status, 200);
  const gala = list.data.requirements.find((r) => r.title.includes('Gala'));
  const booked = gala.proposals.find((p) => p.status === 'BOOKED');

  // Omitted role defaults to CLIENT and gets blocked by 24h cutoff
  const cancelRes = await api(`/api/requirements/${gala._id}/cancel`, {
    method: 'POST',
    role: null,
    body: { proposalId: booked._id, reason: 'Default client role test' },
  });
  assert.equal(cancelRes.status, 403);
});

test('Invalid IDs return 400 and unknown entities return 404', async () => {
  const badReqId = await api('/api/requirements/not-an-id/cancel', {
    method: 'POST',
    body: { proposalId: new mongoose.Types.ObjectId().toString(), reason: 'Valid reason' },
  });
  assert.equal(badReqId.status, 400);

  const badPropId = await api(`/api/requirements/${new mongoose.Types.ObjectId()}/reassign`, {
    method: 'POST',
    body: { newProposalId: 'bad-id' },
  });
  assert.equal(badPropId.status, 400);

  const notFoundReq = await api(`/api/requirements/${new mongoose.Types.ObjectId()}/reassign`, {
    method: 'POST',
    body: { newProposalId: new mongoose.Types.ObjectId().toString() },
  });
  assert.equal(notFoundReq.status, 404);
});

test('COMPLETED requirement blocks cancel and reassign with 409', async () => {
  const { data: list } = await api('/api/requirements');
  const wedding = list.requirements.find((r) => r.title.includes('Wedding'));
  const booked = wedding.proposals.find((p) => p.status === 'BOOKED');
  const active = wedding.proposals.find((p) => p.status === 'ACTIVE');

  await EventRequirement.updateOne({ _id: wedding._id }, { $set: { status: 'COMPLETED' } });

  const cancelCompleted = await api(`/api/requirements/${wedding._id}/cancel`, {
    method: 'POST',
    role: 'ADMIN',
    body: { proposalId: booked._id, reason: 'Cancel completed test' },
  });
  assert.equal(cancelCompleted.status, 409);

  const reassignCompleted = await api(`/api/requirements/${wedding._id}/reassign`, {
    method: 'POST',
    role: 'ADMIN',
    body: { newProposalId: active._id },
  });
  assert.equal(reassignCompleted.status, 409);
});

test('Guardrail 1: Cancelling without valid reason (>= 5 chars) returns 400', async () => {
  const { data: list } = await api('/api/requirements');
  const wedding = list.requirements.find((r) => r.title.includes('Wedding'));
  const booked = wedding.proposals.find((p) => p.status === 'BOOKED');

  const res1 = await api(`/api/requirements/${wedding._id}/cancel`, {
    method: 'POST',
    body: { proposalId: booked._id, reason: '   ab  ' },
  });
  assert.equal(res1.status, 400);
  assert.equal(res1.data.guardrail, 'MANDATORY_REASON');
});

test('Guardrails 2 & 3: State sequence integrity and candidate eligibility return 409', async () => {
  const { data: list } = await api('/api/requirements');
  const catering = list.requirements.find((r) => r.title.includes('Catering'));
  const wedding = list.requirements.find((r) => r.title.includes('Wedding'));
  const bookedCatering = catering.proposals.find((p) => p.status === 'BOOKED');
  const cancelledCatering = catering.proposals.find((p) => p.status === 'CANCELLED');
  const activeCatering = catering.proposals.find((p) => p.status === 'ACTIVE');
  const activeWedding = wedding.proposals.find((p) => p.status === 'ACTIVE');

  const reassignWhileBooked = await api(`/api/requirements/${catering._id}/reassign`, {
    method: 'POST',
    body: { newProposalId: activeCatering._id },
  });
  assert.equal(reassignWhileBooked.status, 409);

  const cancelActive = await api(`/api/requirements/${catering._id}/cancel`, {
    method: 'POST',
    body: { proposalId: activeCatering._id, reason: 'Testing invalid cancel' },
  });
  assert.equal(cancelActive.status, 409);

  const cancelOk = await api(`/api/requirements/${catering._id}/cancel`, {
    method: 'POST',
    body: { proposalId: bookedCatering._id, reason: 'Client requested cuisine adjustment' },
  });
  assert.equal(cancelOk.status, 200);
  assert.equal(cancelOk.data.requirement.status, 'OPEN');

  const reassignToCancelled = await api(`/api/requirements/${catering._id}/reassign`, {
    method: 'POST',
    body: { newProposalId: cancelledCatering._id },
  });
  assert.equal(reassignToCancelled.status, 409);

  const reassignCrossReq = await api(`/api/requirements/${catering._id}/reassign`, {
    method: 'POST',
    body: { newProposalId: activeWedding._id },
  });
  assert.equal(reassignCrossReq.status, 409);
});

test('Guardrail 4: Client reassignment cap (max 2) returns 403 and ADMIN can override', async () => {
  const { data: list } = await api('/api/requirements');
  const catering = list.requirements.find((r) => r.title.includes('Catering'));
  const booked1 = catering.proposals.find((p) => p.status === 'BOOKED');
  const actives = catering.proposals.filter((p) => p.status === 'ACTIVE');

  await api(`/api/requirements/${catering._id}/cancel`, {
    method: 'POST',
    role: 'CLIENT',
    body: { proposalId: booked1._id, reason: 'Second vendor switch needed' },
  });
  const swap2 = await api(`/api/requirements/${catering._id}/reassign`, {
    method: 'POST',
    role: 'CLIENT',
    body: { newProposalId: actives[0]._id },
  });
  assert.equal(swap2.status, 200);
  assert.equal(swap2.data.requirement.reassignmentCount, 2);

  const replacedPro = swap2.data.requirement.proposals.find((p) => p._id === booked1._id);
  assert.equal(replacedPro.status, 'REPLACED');
  assert.equal(replacedPro.cancellationReason, 'Second vendor switch needed');

  // Cannot reassign to REPLACED proposal either
  await api(`/api/requirements/${catering._id}/cancel`, {
    method: 'POST',
    role: 'CLIENT',
    body: { proposalId: actives[0]._id, reason: 'Third swap attempt reason' },
  });
  const reassignToReplaced = await api(`/api/requirements/${catering._id}/reassign`, {
    method: 'POST',
    role: 'ADMIN',
    body: { newProposalId: booked1._id },
  });
  assert.equal(reassignToReplaced.status, 409);

  const swap3Client = await api(`/api/requirements/${catering._id}/reassign`, {
    method: 'POST',
    role: 'CLIENT',
    body: { newProposalId: actives[1]._id },
  });
  assert.equal(swap3Client.status, 403);
  assert.equal(swap3Client.data.guardrail, 'REASSIGNMENT_CAP');

  const swap3Admin = await api(`/api/requirements/${catering._id}/reassign`, {
    method: 'POST',
    role: 'ADMIN',
    body: { newProposalId: actives[1]._id },
  });
  assert.equal(swap3Admin.status, 200);
  assert.equal(swap3Admin.data.requirement.reassignmentCount, 3);
  const lastLog = swap3Admin.data.requirement.auditLogs.at(-1);
  assert.equal(lastLog.action, 'REASSIGNED');
  assert.equal(lastLog.performedByRole, 'ADMIN');
});

test('Guardrail 5: Time-cutoff window (< 24h) blocks CLIENT with 403 and allows ADMIN override', async () => {
  const { data: list } = await api('/api/requirements');
  const gala = list.requirements.find((r) => r.title.includes('Gala'));
  const booked = gala.proposals.find((p) => p.status === 'BOOKED');
  const active = gala.proposals.find((p) => p.status === 'ACTIVE');

  const clientCancel = await api(`/api/requirements/${gala._id}/cancel`, {
    method: 'POST',
    role: 'CLIENT',
    body: { proposalId: booked._id, reason: 'Last minute band change' },
  });
  assert.equal(clientCancel.status, 403);
  assert.equal(clientCancel.data.guardrail, 'TIME_CUTOFF_WINDOW');

  const adminCancel = await api(`/api/requirements/${gala._id}/cancel`, {
    method: 'POST',
    role: 'ADMIN',
    body: { proposalId: booked._id, reason: 'Emergency band illness override' },
  });
  assert.equal(adminCancel.status, 200);

  const clientReassign = await api(`/api/requirements/${gala._id}/reassign`, {
    method: 'POST',
    role: 'CLIENT',
    body: { newProposalId: active._id },
  });
  assert.equal(clientReassign.status, 403);
  assert.equal(clientReassign.data.guardrail, 'TIME_CUTOFF_WINDOW');

  const adminReassign = await api(`/api/requirements/${gala._id}/reassign`, {
    method: 'POST',
    role: 'ADMIN',
    body: { newProposalId: active._id },
  });
  assert.equal(adminReassign.status, 200);
  assert.equal(adminReassign.data.requirement.status, 'CONFIRMED');
  assert.equal(await BookingAuditLog.countDocuments({ requirementId: gala._id }), 3);
});
