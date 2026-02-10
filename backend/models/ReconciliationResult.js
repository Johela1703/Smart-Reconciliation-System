const mongoose = require('mongoose');

const reconciliationResultSchema = new mongoose.Schema({
  uploadJobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'UploadJob',
    required: true,
    index: true
  },
  uploadedRecordId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Record',
    required: true,
    index: true
  },
  systemRecordId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Record'
  },
  status: {
    type: String,
    enum: ['MATCHED', 'PARTIALLY_MATCHED', 'NOT_MATCHED', 'DUPLICATE'],
    required: true,
    index: true
  },
  matchScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  mismatchedFields: [{
    field: String,
    systemValue: mongoose.Schema.Types.Mixed,
    uploadedValue: mongoose.Schema.Types.Mixed,
    variance: String
  }],
  matchDetails: {
    type: mongoose.Schema.Types.Mixed
  },
  duplicateOf: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Record'
  }],
  manuallyResolved: {
    type: Boolean,
    default: false
  },
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  resolvedAt: {
    type: Date
  },
  resolutionNotes: {
    type: String
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
reconciliationResultSchema.index({ uploadJobId: 1, status: 1 });
reconciliationResultSchema.index({ uploadedRecordId: 1 });
reconciliationResultSchema.index({ systemRecordId: 1 });
reconciliationResultSchema.index({ status: 1, matchScore: -1 });

module.exports = mongoose.model('ReconciliationResult', reconciliationResultSchema);
