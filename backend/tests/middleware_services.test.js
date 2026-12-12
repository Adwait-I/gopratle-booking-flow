const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const { parseUserRole, VALID_ROLES } = require('../src/middleware/role');
const { seedDatabase } = require('../src/services/seedService');
const {
  MAX_CLIENT_REASSIGNMENTS,
  CUTOFF_HOURS,
  getAllPopulatedRequirements,
  getPopulatedRequirementById,
} = require('../src/services/requirementService');

test.before(async () => {
  const conn = await connectDB(
    process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/gopratle_test_services'
  );
  assert.equal(conn.readyState, 1);
  // Calling connectDB again while connected should return existing connection cleanly
  const conn2 = await connectDB();
  assert.equal(conn2.readyState, 1);
});

test.after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('parseUserRole middleware defaults, normalizes, and rejects invalid roles', () => {
  assert.deepEqual(VALID_ROLES, ['CLIENT', 'ADMIN']);

  const createRes = () => {
    const out = { statusCode: 200, body: null };
    return {
      out,
      status(code) {
        out.statusCode = code;
        return this;
      },
      json(payload) {
        out.body = payload;
        return this;
      },
    };
  };

  // Missing header defaults to CLIENT
  let nextCalled = false;
  const reqMissing = { header: () => undefined };
  parseUserRole(reqMissing, createRes(), () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(reqMissing.userRole, 'CLIENT');

  // Lowercase with spaces normalizes to ADMIN
  nextCalled = false;
  const reqAdmin = { header: () => '  admin  ' };
  parseUserRole(reqAdmin, createRes(), () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(reqAdmin.userRole, 'ADMIN');

  // Invalid role returns 400 without calling next
  nextCalled = false;
  const resInvalid = createRes();
  parseUserRole({ header: () => 'SUPERUSER' }, resInvalid, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(resInvalid.out.statusCode, 400);
  assert.equal(resInvalid.out.body.error, 'INVALID_ROLE');
});

test('seedDatabase is idempotent and creates exact scenario distributions', async () => {
  const firstRun = await seedDatabase();
  const secondRun = await seedDatabase();

  assert.equal(firstRun.length, 3);
  assert.equal(secondRun.length, 3);

  const wedding = secondRun.find((r) => r.title === 'Luxury Wedding Candid Photography');
  const gala = secondRun.find((r) => r.title === 'Corporate Annual Gala Live Band');
  const catering = secondRun.find((r) => r.title === 'Tech Summit Gourmet Catering');

  assert.ok(wedding && gala && catering);

  // Wedding: 1 BOOKED, 4 ACTIVE
  assert.equal(wedding.proposals.filter((p) => p.status === 'BOOKED').length, 1);
  assert.equal(wedding.proposals.filter((p) => p.status === 'ACTIVE').length, 4);
  assert.equal(wedding.guardrails.withinCutoffWindow, false);

  // Gala: 1 BOOKED, 4 ACTIVE, within 24h cutoff
  assert.equal(gala.proposals.filter((p) => p.status === 'BOOKED').length, 1);
  assert.equal(gala.proposals.filter((p) => p.status === 'ACTIVE').length, 4);
  assert.equal(gala.guardrails.withinCutoffWindow, true);

  // Catering: 1 BOOKED, 1 CANCELLED, 3 ACTIVE, 3 chronological audit logs
  assert.equal(catering.proposals.filter((p) => p.status === 'BOOKED').length, 1);
  assert.equal(catering.proposals.filter((p) => p.status === 'CANCELLED').length, 1);
  assert.equal(catering.proposals.filter((p) => p.status === 'ACTIVE').length, 3);
  assert.equal(catering.reassignmentCount, 1);
  assert.deepEqual(
    catering.auditLogs.map((l) => l.action),
    ['INITIAL_BOOKING', 'CANCELLED', 'REASSIGNED']
  );
});

test('requirementService populates guardrails and handles unknown IDs', async () => {
  assert.equal(MAX_CLIENT_REASSIGNMENTS, 2);
  assert.equal(CUTOFF_HOURS, 24);

  const all = await getAllPopulatedRequirements();
  assert.equal(all.length, 3);

  const found = await getPopulatedRequirementById(all[0]._id);
  assert.ok(found);
  assert.equal(found.title, all[0].title);
  assert.equal(typeof found.guardrails.hoursUntilEvent, 'number');

  const missing = await getPopulatedRequirementById(new mongoose.Types.ObjectId());
  assert.equal(missing, null);
});
