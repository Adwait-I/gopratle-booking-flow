const express = require('express');
const mongoose = require('mongoose');
const EventRequirement = require('../models/EventRequirement');
const Proposal = require('../models/Proposal');
const BookingAuditLog = require('../models/BookingAuditLog');
const {
  MAX_CLIENT_REASSIGNMENTS,
  CUTOFF_HOURS,
  getAllPopulatedRequirements,
  getPopulatedRequirementById,
} = require('../services/requirementService');

const router = express.Router();

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function getHoursUntilEvent(eventStartTime) {
  return (new Date(eventStartTime).getTime() - Date.now()) / (1000 * 60 * 60);
}

// GET /api/requirements
router.get('/', async (_req, res, next) => {
  try {
    const requirements = await getAllPopulatedRequirements();
    res.json({ requirements });
  } catch (err) {
    next(err);
  }
});

// POST /api/requirements/:id/cancel
router.post('/:id/cancel', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { proposalId, reason } = req.body || {};

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        error: 'INVALID_REQUIREMENT_ID',
        message: 'Invalid event requirement ID.',
      });
    }

    if (!proposalId || !isValidObjectId(proposalId)) {
      return res.status(400).json({
        error: 'INVALID_PROPOSAL_ID',
        message: 'A valid proposalId is required to cancel a booking.',
      });
    }

    // Guardrail 1 — Mandatory Reason (400 Bad Request)
    const trimmedReason = typeof reason === 'string' ? reason.trim() : '';
    if (trimmedReason.length < 5) {
      return res.status(400).json({
        error: 'GUARDRAIL_REASON_REQUIRED',
        guardrail: 'MANDATORY_REASON',
        message: 'Cancellation reason is mandatory and must be at least 5 characters long.',
      });
    }

    const requirement = await EventRequirement.findById(id);
    if (!requirement) {
      return res.status(404).json({
        error: 'REQUIREMENT_NOT_FOUND',
        message: 'Event requirement not found.',
      });
    }

    if (requirement.status === 'COMPLETED') {
      return res.status(409).json({
        error: 'GUARDRAIL_STATE_INTEGRITY',
        guardrail: 'STATE_SEQUENCE_INTEGRITY',
        message: 'Cannot cancel a booking for an already COMPLETED event requirement.',
      });
    }

    const proposal = await Proposal.findById(proposalId);
    if (!proposal) {
      return res.status(404).json({
        error: 'PROPOSAL_NOT_FOUND',
        message: 'Proposal not found.',
      });
    }

    // Guardrail 3 — State Sequence Integrity (409 Conflict)
    if (String(proposal.requirementId) !== String(requirement._id)) {
      return res.status(409).json({
        error: 'GUARDRAIL_STATE_INTEGRITY',
        guardrail: 'STATE_SEQUENCE_INTEGRITY',
        message: 'Selected proposal does not belong to this event requirement.',
      });
    }

    if (proposal.status !== 'BOOKED') {
      return res.status(409).json({
        error: 'GUARDRAIL_STATE_INTEGRITY',
        guardrail: 'STATE_SEQUENCE_INTEGRITY',
        message: `Only a currently BOOKED proposal can be cancelled. Current status is '${proposal.status}'.`,
      });
    }

    // Guardrail 5 — Time-Cutoff Window (403 Forbidden for CLIENT within 24 hours)
    const hoursRemaining = getHoursUntilEvent(requirement.eventStartTime);
    const withinCutoff = hoursRemaining < CUTOFF_HOURS;
    if (req.userRole === 'CLIENT' && withinCutoff) {
      return res.status(403).json({
        error: 'GUARDRAIL_TIME_CUTOFF',
        guardrail: 'TIME_CUTOFF_WINDOW',
        message: `Time-Cutoff Guardrail: Clients cannot cancel within ${CUTOFF_HOURS} hours of event start (${Math.max(0, hoursRemaining).toFixed(1)}h remaining). Please contact Admin support for an override.`,
      });
    }

    proposal.status = 'CANCELLED';
    proposal.cancellationReason = trimmedReason;
    await proposal.save();

    requirement.status = 'OPEN';
    await requirement.save();

    await BookingAuditLog.create({
      requirementId: requirement._id,
      action: 'CANCELLED',
      proposalId: proposal._id,
      previousProposalId: null,
      professionalName: proposal.professionalName,
      quoteAmount: proposal.quoteAmount,
      reason: trimmedReason,
      performedByRole: req.userRole,
      timestamp: new Date(),
    });

    const updated = await getPopulatedRequirementById(requirement._id);
    const adminBypassedCutoff = req.userRole === 'ADMIN' && withinCutoff;

    return res.json({
      message: adminBypassedCutoff
        ? `Booking cancelled with ADMIN override (bypassed ${CUTOFF_HOURS}h cutoff window).`
        : 'Booking cancelled successfully. Select an ACTIVE proposal to reassign.',
      requirement: updated,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/requirements/:id/reassign
router.post('/:id/reassign', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { newProposalId } = req.body || {};

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        error: 'INVALID_REQUIREMENT_ID',
        message: 'Invalid event requirement ID.',
      });
    }

    if (!newProposalId || !isValidObjectId(newProposalId)) {
      return res.status(400).json({
        error: 'INVALID_PROPOSAL_ID',
        message: 'A valid newProposalId is required to reassign.',
      });
    }

    const requirement = await EventRequirement.findById(id);
    if (!requirement) {
      return res.status(404).json({
        error: 'REQUIREMENT_NOT_FOUND',
        message: 'Event requirement not found.',
      });
    }

    if (requirement.status === 'COMPLETED') {
      return res.status(409).json({
        error: 'GUARDRAIL_STATE_INTEGRITY',
        guardrail: 'STATE_SEQUENCE_INTEGRITY',
        message: 'Cannot reassign a completed event requirement.',
      });
    }

    // Guardrail 3 — State Sequence Integrity (409 Conflict)
    const existingBooked = await Proposal.findOne({
      requirementId: requirement._id,
      status: 'BOOKED',
    });

    if (existingBooked) {
      return res.status(409).json({
        error: 'GUARDRAIL_STATE_INTEGRITY',
        guardrail: 'STATE_SEQUENCE_INTEGRITY',
        message: `Cannot reassign while '${existingBooked.professionalName}' is still BOOKED. Cancel the current booking first.`,
      });
    }

    const newProposal = await Proposal.findById(newProposalId);
    if (!newProposal) {
      return res.status(404).json({
        error: 'PROPOSAL_NOT_FOUND',
        message: 'Target proposal not found.',
      });
    }

    // Guardrail 2 — Candidate Eligibility (409 Conflict)
    if (String(newProposal.requirementId) !== String(requirement._id)) {
      return res.status(409).json({
        error: 'GUARDRAIL_CANDIDATE_INELIGIBLE',
        guardrail: 'CANDIDATE_ELIGIBILITY',
        message: 'Selected proposal does not belong to this event requirement.',
      });
    }

    if (newProposal.status !== 'ACTIVE') {
      return res.status(409).json({
        error: 'GUARDRAIL_CANDIDATE_INELIGIBLE',
        guardrail: 'CANDIDATE_ELIGIBILITY',
        message: `Cannot reassign to a '${newProposal.status}' proposal. Only ACTIVE proposals are eligible.`,
      });
    }

    // Guardrail 4 — Reassignment Cap (403 Forbidden for CLIENT)
    const capReached = requirement.reassignmentCount >= MAX_CLIENT_REASSIGNMENTS;
    if (req.userRole === 'CLIENT' && capReached) {
      return res.status(403).json({
        error: 'GUARDRAIL_REASSIGNMENT_CAP',
        guardrail: 'REASSIGNMENT_CAP',
        message: `Reassignment Cap Guardrail: Clients are limited to ${MAX_CLIENT_REASSIGNMENTS} reassignments per requirement (${requirement.reassignmentCount}/${MAX_CLIENT_REASSIGNMENTS} used). Switch to ADMIN or contact support to override.`,
      });
    }

    // Guardrail 5 — Time-Cutoff Window (403 Forbidden for CLIENT)
    const hoursRemaining = getHoursUntilEvent(requirement.eventStartTime);
    const withinCutoff = hoursRemaining < CUTOFF_HOURS;
    if (req.userRole === 'CLIENT' && withinCutoff) {
      return res.status(403).json({
        error: 'GUARDRAIL_TIME_CUTOFF',
        guardrail: 'TIME_CUTOFF_WINDOW',
        message: `Time-Cutoff Guardrail: Clients cannot reassign within ${CUTOFF_HOURS} hours of event start (${Math.max(0, hoursRemaining).toFixed(1)}h remaining). Please contact Admin support for an override.`,
      });
    }

    // Find the most recently CANCELLED proposal to transition to REPLACED
    let previousProposal = null;
    const latestCancelLog = await BookingAuditLog.findOne({
      requirementId: requirement._id,
      action: 'CANCELLED',
    }).sort({ timestamp: -1, _id: -1 });

    if (latestCancelLog) {
      const loggedPrev = await Proposal.findById(latestCancelLog.proposalId);
      if (loggedPrev && loggedPrev.status === 'CANCELLED') {
        previousProposal = loggedPrev;
      }
    }

    if (!previousProposal) {
      previousProposal = await Proposal.findOne({
        requirementId: requirement._id,
        status: 'CANCELLED',
      }).sort({ updatedAt: -1, _id: -1 });
    }

    if (previousProposal) {
      previousProposal.status = 'REPLACED';
      // Preserve previousProposal.cancellationReason untouched
      await previousProposal.save();
    }

    newProposal.status = 'BOOKED';
    await newProposal.save();

    requirement.reassignmentCount += 1;
    requirement.status = 'CONFIRMED';
    await requirement.save();

    await BookingAuditLog.create({
      requirementId: requirement._id,
      action: 'REASSIGNED',
      proposalId: newProposal._id,
      previousProposalId: previousProposal ? previousProposal._id : null,
      professionalName: newProposal.professionalName,
      quoteAmount: newProposal.quoteAmount,
      reason: previousProposal
        ? `Reassigned from ${previousProposal.professionalName}`
        : 'Reassigned to new professional',
      performedByRole: req.userRole,
      timestamp: new Date(),
    });

    const updated = await getPopulatedRequirementById(requirement._id);
    const overrides = [];
    if (req.userRole === 'ADMIN' && capReached) overrides.push('reassignment cap');
    if (req.userRole === 'ADMIN' && withinCutoff) overrides.push(`${CUTOFF_HOURS}h time cutoff`);

    return res.json({
      message:
        overrides.length > 0
          ? `Reassigned to ${newProposal.professionalName} with ADMIN override (bypassed ${overrides.join(' & ')}).`
          : `Successfully reassigned booking to ${newProposal.professionalName}.`,
      requirement: updated,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
