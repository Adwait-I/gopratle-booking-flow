const mongoose = require('mongoose');

const proposalSchema = new mongoose.Schema(
  {
    requirementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EventRequirement',
      required: [true, 'requirementId is required'],
      index: true,
    },
    professionalName: {
      type: String,
      required: [true, 'Professional name is required'],
      trim: true,
    },
    professionalEmail: {
      type: String,
      required: [true, 'Professional email is required'],
      trim: true,
      lowercase: true,
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 4.5,
    },
    quoteAmount: {
      type: Number,
      required: [true, 'Quote amount is required'],
      min: 0,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'BOOKED', 'CANCELLED', 'REPLACED'],
      default: 'ACTIVE',
    },
    cancellationReason: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Proposal', proposalSchema);
