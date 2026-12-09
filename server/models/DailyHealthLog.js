const mongoose = require('mongoose');

const symptomSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    severity: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
      validate: {
        validator: Number.isInteger,
        message: 'Severity must be an integer from 1 to 10.',
      },
    },
  },
  { _id: false }
);

const dailyHealthLogSchema = new mongoose.Schema({
  patientId: {
    type: String,
    required: true,
    trim: true,
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now,
  },
  symptoms: {
    type: [symptomSchema],
    required: true,
    validate: {
      validator: (symptoms) => symptoms.length > 0,
      message: 'A health log must contain at least one symptom.',
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  source: {
    type: String,
    trim: true,
  },
});

dailyHealthLogSchema.index({ patientId: 1, timestamp: 1 });

module.exports = mongoose.model('DailyHealthLog', dailyHealthLogSchema);