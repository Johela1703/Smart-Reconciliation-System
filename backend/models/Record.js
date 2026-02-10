const mongoose = require('mongoose');

const recordSchema = new mongoose.Schema({
  uploadJobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'UploadJob',
    required: true,
    index: true
  },
  transactionId: {
    type: String,
    required: true,
    index: true
  },
  amount: {
    type: Number,
    required: true
  },
  referenceNumber: {
    type: String,
    required: true,
    index: true
  },
  transactionDate: {
    type: Date,
    required: true,
    index: true
  },
  additionalData: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  recordType: {
    type: String,
    enum: ['SYSTEM', 'UPLOADED'],
    default: 'UPLOADED',
    index: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Compound indexes for efficient reconciliation
recordSchema.index({ transactionId: 1, amount: 1 });
recordSchema.index({ referenceNumber: 1, amount: 1 });
recordSchema.index({ uploadJobId: 1, transactionId: 1 });
recordSchema.index({ uploadJobId: 1, recordType: 1 });

module.exports = mongoose.model('Record', recordSchema);
