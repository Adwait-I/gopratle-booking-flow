const mongoose = require('mongoose');

const bookingAuditLogSchema = new mongoose.Schema(
  {
    requirementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EventRequirement',
      required: [true, 'requirementId is required'],
      index: true,
    },
    action: {
      type: String,
      enum: ['INITIAL_BOOKING', 'CANCELLED', 'REASSIGNED'],
      required: [true, 'Audit action is required'],
    },
    proposalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Proposal',
      required: [true, 'proposalId is required'],
    },
    previousProposalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Proposal',
      default: null,
    },
    professionalName: {
      type: String,
      required: [true, 'professionalName is required'],
      trim: true,
    },
    quoteAmount: {
      type: Number,
      required: [true, 'quoteAmount is required'],
    },
    reason: {
      type: String,
      default: null,
    },
    performedByRole: {
      type: String,
      enum: ['CLIENT', 'ADMIN'],
      required: [true, 'performedByRole is required'],
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

// Enforce append-only immutability against accidental mutations
const rejectMutation = function rejectMutation(next) {
  next(new Error('BookingAuditLog records are immutable and cannot be modified or deleted.'));
};

bookingAuditLogSchema.pre('updateOne', rejectMutation);
bookingAuditLogSchema.pre('updateMany', rejectMutation);
bookingAuditLogSchema.pre('findOneAndUpdate', rejectMutation);
bookingAuditLogSchema.pre('findOneAndReplace', rejectMutation);
bookingAuditLogSchema.pre('findOneAndDelete', rejectMutation);
bookingAuditLogSchema.pre('deleteOne', rejectMutation);

module.exports = mongoose.model('BookingAuditLog', bookingAuditLogSchema);
