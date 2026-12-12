const EventRequirement = require('../models/EventRequirement');
const Proposal = require('../models/Proposal');
const BookingAuditLog = require('../models/BookingAuditLog');
const { getAllPopulatedRequirements } = require('./requirementService');

async function seedDatabase() {
  await Promise.all([
    BookingAuditLog.deleteMany({}),
    Proposal.deleteMany({}),
    EventRequirement.deleteMany({}),
  ]);

  const now = Date.now();
  const HOUR = 60 * 60 * 1000;
  const DAY = 24 * HOUR;

  // 1. Luxury Wedding Candid Photography (7 days from now: 1 BOOKED, 4 ACTIVE)
  const req1 = await EventRequirement.create({
    title: 'Luxury Wedding Candid Photography',
    category: 'Photography',
    city: 'Mumbai',
    eventStartTime: new Date(now + 7 * DAY),
    status: 'CONFIRMED',
    reassignmentCount: 0,
  });

  const req1Proposals = await Proposal.insertMany([
    {
      requirementId: req1._id,
      professionalName: 'Aarav Mehta — Prism Weddings',
      professionalEmail: 'aarav.mehta@prismweddings.in',
      rating: 4.9,
      quoteAmount: 95000,
      status: 'BOOKED',
    },
    {
      requirementId: req1._id,
      professionalName: 'Zoya Kapoor — Kaleidoscope Films',
      professionalEmail: 'zoya@kaleidoscopefilms.in',
      rating: 4.8,
      quoteAmount: 88000,
      status: 'ACTIVE',
    },
    {
      requirementId: req1._id,
      professionalName: 'Vikramaditya Rao — Golden Hour Studio',
      professionalEmail: 'vikram@goldenhourstudio.in',
      rating: 4.7,
      quoteAmount: 105000,
      status: 'ACTIVE',
    },
    {
      requirementId: req1._id,
      professionalName: 'Neha Sharma — ShutterCraft Collective',
      professionalEmail: 'neha@shuttercraft.in',
      rating: 4.6,
      quoteAmount: 79000,
      status: 'ACTIVE',
    },
    {
      requirementId: req1._id,
      professionalName: 'Kabir Malhotra — Lumiere Lens',
      professionalEmail: 'kabir@lumierelens.in',
      rating: 4.5,
      quoteAmount: 92000,
      status: 'ACTIVE',
    },
  ]);

  await BookingAuditLog.create({
    requirementId: req1._id,
    action: 'INITIAL_BOOKING',
    proposalId: req1Proposals[0]._id,
    previousProposalId: null,
    professionalName: req1Proposals[0].professionalName,
    quoteAmount: req1Proposals[0].quoteAmount,
    reason: 'Initial booking confirmed by client',
    performedByRole: 'CLIENT',
    timestamp: new Date(now - 3 * DAY),
  });

  // 2. Corporate Annual Gala Live Band (10 hours from now: 1 BOOKED, 4 ACTIVE)
  const req2 = await EventRequirement.create({
    title: 'Corporate Annual Gala Live Band',
    category: 'Entertainment',
    city: 'Bengaluru',
    eventStartTime: new Date(now + 10 * HOUR),
    status: 'CONFIRMED',
    reassignmentCount: 0,
  });

  const req2Proposals = await Proposal.insertMany([
    {
      requirementId: req2._id,
      professionalName: 'The Echo Collective',
      professionalEmail: 'bookings@echocollective.in',
      rating: 4.9,
      quoteAmount: 125000,
      status: 'BOOKED',
    },
    {
      requirementId: req2._id,
      professionalName: 'Indie Pulse Quartet',
      professionalEmail: 'hello@indiepulse.in',
      rating: 4.7,
      quoteAmount: 110000,
      status: 'ACTIVE',
    },
    {
      requirementId: req2._id,
      professionalName: 'Jazz & Tonic Ensemble',
      professionalEmail: 'contact@jazzandtonic.in',
      rating: 4.8,
      quoteAmount: 135000,
      status: 'ACTIVE',
    },
    {
      requirementId: req2._id,
      professionalName: 'Velvet Strings Live',
      professionalEmail: 'events@velvetstrings.in',
      rating: 4.6,
      quoteAmount: 98000,
      status: 'ACTIVE',
    },
    {
      requirementId: req2._id,
      professionalName: 'Rhythm Syndicate',
      professionalEmail: 'booking@rhythmsyndicate.in',
      rating: 4.5,
      quoteAmount: 115000,
      status: 'ACTIVE',
    },
  ]);

  await BookingAuditLog.create({
    requirementId: req2._id,
    action: 'INITIAL_BOOKING',
    proposalId: req2Proposals[0]._id,
    previousProposalId: null,
    professionalName: req2Proposals[0].professionalName,
    quoteAmount: req2Proposals[0].quoteAmount,
    reason: 'Initial booking confirmed by client',
    performedByRole: 'CLIENT',
    timestamp: new Date(now - 5 * DAY),
  });

  // 3. Tech Summit Gourmet Catering (14 days from now: 1 BOOKED, 1 CANCELLED, 3 ACTIVE)
  const req3 = await EventRequirement.create({
    title: 'Tech Summit Gourmet Catering',
    category: 'Catering',
    city: 'Delhi',
    eventStartTime: new Date(now + 14 * DAY),
    status: 'CONFIRMED',
    reassignmentCount: 1,
  });

  const req3Proposals = await Proposal.insertMany([
    {
      requirementId: req3._id,
      professionalName: 'Saffron & Sage Hospitality',
      professionalEmail: 'events@saffronandsage.in',
      rating: 4.9,
      quoteAmount: 240000,
      status: 'BOOKED',
    },
    {
      requirementId: req3._id,
      professionalName: 'Spice Route Banquets',
      professionalEmail: 'sales@spiceroutebanquets.in',
      rating: 4.4,
      quoteAmount: 215000,
      status: 'CANCELLED',
      cancellationReason: 'Menu tasting lacked required vegan and gluten-free corporate stations',
    },
    {
      requirementId: req3._id,
      professionalName: 'Delhi Royal Kitchens',
      professionalEmail: 'catering@delhiroyalkitchens.in',
      rating: 4.8,
      quoteAmount: 255000,
      status: 'ACTIVE',
    },
    {
      requirementId: req3._id,
      professionalName: 'Urban Platter Artisans',
      professionalEmail: 'hello@urbanplatter.in',
      rating: 4.7,
      quoteAmount: 228000,
      status: 'ACTIVE',
    },
    {
      requirementId: req3._id,
      professionalName: 'Bistro Craft Collective',
      professionalEmail: 'bookings@bistrocraft.in',
      rating: 4.6,
      quoteAmount: 235000,
      status: 'ACTIVE',
    },
  ]);

  await BookingAuditLog.insertMany([
    {
      requirementId: req3._id,
      action: 'INITIAL_BOOKING',
      proposalId: req3Proposals[1]._id,
      previousProposalId: null,
      professionalName: req3Proposals[1].professionalName,
      quoteAmount: req3Proposals[1].quoteAmount,
      reason: 'Initial booking confirmed by client',
      performedByRole: 'CLIENT',
      timestamp: new Date(now - 4 * DAY),
    },
    {
      requirementId: req3._id,
      action: 'CANCELLED',
      proposalId: req3Proposals[1]._id,
      previousProposalId: null,
      professionalName: req3Proposals[1].professionalName,
      quoteAmount: req3Proposals[1].quoteAmount,
      reason: 'Menu tasting lacked required vegan and gluten-free corporate stations',
      performedByRole: 'CLIENT',
      timestamp: new Date(now - 2 * DAY),
    },
    {
      requirementId: req3._id,
      action: 'REASSIGNED',
      proposalId: req3Proposals[0]._id,
      previousProposalId: req3Proposals[1]._id,
      professionalName: req3Proposals[0].professionalName,
      quoteAmount: req3Proposals[0].quoteAmount,
      reason: 'Reassigned from Spice Route Banquets',
      performedByRole: 'CLIENT',
      timestamp: new Date(now - 2 * DAY + 2 * HOUR),
    },
  ]);

  return getAllPopulatedRequirements();
}

module.exports = { seedDatabase };
