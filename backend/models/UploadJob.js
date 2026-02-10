const mongoose = require('mongoose');

const uploadJobSchema = new mongoose.Schema({
  fileName: {
    type: String,
    required: true
  },
  fileHash: {
    type: String,
    required: true,
    index: true
  },
  filePath: {
    type: String,
    required: true
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  status: {
    type: String,
    enum: ['PROCESSING', 'COMPLETED', 'FAILED', 'PENDING'],
    default: 'PENDING',
    index: true
  },
  totalRecords: {
    type: Number,
    default: 0
  },
  processedRecords: {
    type: Number,
    default: 0
  },
  matchedRecords: {
    type: Number,
    default: 0
  },
  unmatchedRecords: {
    type: Number,
    default: 0
  },
  partiallyMatchedRecords: {
    type: Number,
    default: 0
  },
  duplicateRecords: {
    type: Number,
    default: 0
  },
  columnMapping: {
    type: Map,
    of: String,
    required: true
  },
  errorMessage: {
    type: String
  },
  processingStartedAt: {
    type: Date
  },
  processingCompletedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Index for efficient queries
uploadJobSchema.index({ uploadedBy: 1, createdAt: -1 });
uploadJobSchema.index({ status: 1, createdAt: -1 });
uploadJobSchema.index({ fileHash: 1, uploadedBy: 1 });

module.exports = mongoose.model('UploadJob', uploadJobSchema);
