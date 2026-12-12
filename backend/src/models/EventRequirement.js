const mongoose = require('mongoose');

const eventRequirementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event requirement title is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Event category is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    eventStartTime: {
      type: Date,
      required: [true, 'Event start time is required'],
    },
    status: {
      type: String,
      enum: ['OPEN', 'CONFIRMED', 'COMPLETED'],
      default: 'CONFIRMED',
    },
    reassignmentCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('EventRequirement', eventRequirementSchema);
