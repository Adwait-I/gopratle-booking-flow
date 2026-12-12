const EventRequirement = require('../models/EventRequirement');
const Proposal = require('../models/Proposal');
const BookingAuditLog = require('../models/BookingAuditLog');

const MAX_CLIENT_REASSIGNMENTS = 2;
const CUTOFF_HOURS = 24;

function buildPopulatedRequirement(requirementDoc, proposals, auditLogs) {
  const reqObj = requirementDoc.toObject ? requirementDoc.toObject() : { ...requirementDoc };
  const nowMs = Date.now();
  const startMs = new Date(reqObj.eventStartTime).getTime();
  const hoursUntilEvent = (startMs - nowMs) / (1000 * 60 * 60);

  return {
    ...reqObj,
    proposals,
    auditLogs,
    guardrails: {
      maxClientReassignments: MAX_CLIENT_REASSIGNMENTS,
      cutoffHours: CUTOFF_HOURS,
      hoursUntilEvent: Number(hoursUntilEvent.toFixed(2)),
      withinCutoffWindow: hoursUntilEvent < CUTOFF_HOURS,
      clientCapReached: reqObj.reassignmentCount >= MAX_CLIENT_REASSIGNMENTS,
    },
  };
}

async function getAllPopulatedRequirements() {
  const requirements = await EventRequirement.find().sort({ createdAt: 1, _id: 1 }).lean();
  const reqIds = requirements.map((r) => r._id);

  const [proposals, auditLogs] = await Promise.all([
    Proposal.find({ requirementId: { $in: reqIds } }).sort({ createdAt: 1, _id: 1 }).lean(),
    BookingAuditLog.find({ requirementId: { $in: reqIds } }).sort({ timestamp: 1, _id: 1 }).lean(),
  ]);

  const proposalsByReq = new Map();
  for (const p of proposals) {
    const key = String(p.requirementId);
    if (!proposalsByReq.has(key)) proposalsByReq.set(key, []);
    proposalsByReq.get(key).push(p);
  }

  const logsByReq = new Map();
  for (const log of auditLogs) {
    const key = String(log.requirementId);
    if (!logsByReq.has(key)) logsByReq.set(key, []);
    logsByReq.get(key).push(log);
  }

  return requirements.map((req) =>
    buildPopulatedRequirement(
      req,
      proposalsByReq.get(String(req._id)) || [],
      logsByReq.get(String(req._id)) || []
    )
  );
}

async function getPopulatedRequirementById(requirementId) {
  const requirement = await EventRequirement.findById(requirementId).lean();
  if (!requirement) return null;

  const [proposals, auditLogs] = await Promise.all([
    Proposal.find({ requirementId }).sort({ createdAt: 1, _id: 1 }).lean(),
    BookingAuditLog.find({ requirementId }).sort({ timestamp: 1, _id: 1 }).lean(),
  ]);

  return buildPopulatedRequirement(requirement, proposals, auditLogs);
}

module.exports = {
  MAX_CLIENT_REASSIGNMENTS,
  CUTOFF_HOURS,
  getAllPopulatedRequirements,
  getPopulatedRequirementById,
};
