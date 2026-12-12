const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const EventRequirement = require('../src/models/EventRequirement');
const Proposal = require('../src/models/Proposal');
const BookingAuditLog = require('../src/models/BookingAuditLog');

test.before(async () => {
  await connectDB(process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/gopratle_test_models');
});

test.after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test.beforeEach(async () => {
  await Promise.all([
    BookingAuditLog.deleteMany({}),
    Proposal.deleteMany({}),
    EventRequirement.deleteMany({}),
  ]);
});

test('EventRequirement model enforces required fields, enums, and defaults', async () => {
  const valid = await EventRequirement.create({
    title: 'Product Launch Audio',
    category: 'DJ & Sound',
    city: 'Pune',
    eventStartTime: new Date(Date.now() + 86400000),
  });
  assert.equal(valid.status, 'CONFIRMED');
  assert.equal(valid.reassignmentCount, 0);

  await assert.rejects(
    EventRequirement.create({ title: 'Missing fields' }),
    (err) => err.name === 'ValidationError'
  );

  await assert.rejects(
    EventRequirement.create({
      title: 'Bad Status',
      category: 'Photography',
      city: 'Mumbai',
      eventStartTime: new Date(),
      status: 'INVALID_STATUS',
    }),
    (err) => err.name === 'ValidationError'
  );

  await assert.rejects(
    EventRequirement.create({
      title: 'Negative Count',
      category: 'Photography',
      city: 'Mumbai',
      eventStartTime: new Date(),
      reassignmentCount: -1,
    }),
    (err) => err.name === 'ValidationError'
  );
});

test('Proposal model enforces required fields, enums, bounds, and normalization', async () => {
  const reqId = new mongoose.Types.ObjectId();

  const proposal = await Proposal.create({
    requirementId: reqId,
    professionalName: '  Studio Nova  ',
    professionalEmail: '  HELLO@STUDIONOVA.IN ',
    rating: 4.8,
    quoteAmount: 50000,
  });

  assert.equal(proposal.status, 'ACTIVE');
  assert.equal(proposal.cancellationReason, null);
  assert.equal(proposal.professionalName, 'Studio Nova');
  assert.equal(proposal.professionalEmail, 'hello@studionova.in');

  await assert.rejects(
    Proposal.create({
      requirementId: reqId,
      professionalName: 'Bad Rating',
      professionalEmail: 'a@b.com',
      rating: 6,
      quoteAmount: 1000,
    }),
    (err) => err.name === 'ValidationError'
  );

  await assert.rejects(
    Proposal.create({
      requirementId: reqId,
      professionalName: 'Negative Quote',
      professionalEmail: 'a@b.com',
      quoteAmount: -50,
    }),
    (err) => err.name === 'ValidationError'
  );

  await assert.rejects(
    Proposal.create({
      requirementId: reqId,
      professionalName: 'Bad Status',
      professionalEmail: 'a@b.com',
      quoteAmount: 1000,
      status: 'ARCHIVED',
    }),
    (err) => err.name === 'ValidationError'
  );
});

test('BookingAuditLog validates enums and blocks all update/delete mutation hooks', async () => {
  const reqId = new mongoose.Types.ObjectId();
  const propId = new mongoose.Types.ObjectId();

  await assert.rejects(
    BookingAuditLog.create({
      requirementId: reqId,
      action: 'UNKNOWN_ACTION',
      proposalId: propId,
      professionalName: 'Test Pro',
      quoteAmount: 10000,
      performedByRole: 'CLIENT',
    }),
    (err) => err.name === 'ValidationError'
  );

  const entry = await BookingAuditLog.create({
    requirementId: reqId,
    action: 'INITIAL_BOOKING',
    proposalId: propId,
    professionalName: 'Test Pro',
    quoteAmount: 10000,
    performedByRole: 'CLIENT',
  });

  await assert.rejects(
    BookingAuditLog.updateOne({ _id: entry._id }, { $set: { reason: 'tamper' } }),
    /immutable/
  );
  await assert.rejects(
    BookingAuditLog.updateMany({ _id: entry._id }, { $set: { reason: 'tamper' } }),
    /immutable/
  );
  await assert.rejects(
    BookingAuditLog.findOneAndUpdate({ _id: entry._id }, { $set: { reason: 'tamper' } }),
    /immutable/
  );
  await assert.rejects(
    BookingAuditLog.findOneAndReplace({ _id: entry._id }, { reason: 'tamper' }),
    /immutable/
  );
  await assert.rejects(
    BookingAuditLog.findOneAndDelete({ _id: entry._id }),
    /immutable/
  );
  await assert.rejects(
    BookingAuditLog.deleteOne({ _id: entry._id }),
    /immutable/
  );
});
