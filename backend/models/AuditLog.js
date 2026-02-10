const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  entityType: {
    type: String,
    enum: ['Record', 'ReconciliationResult', 'UploadJob', 'User'],
    required: true,
    index: true
  },
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    index: true
  },
  action: {
    type: String,
    enum: ['CREATE', 'UPDATE', 'DELETE', 'RECONCILE', 'RESOLVE', 'UPLOAD'],
    required: true,
    index: true
  },
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  oldValue: {
    type: mongoose.Schema.Types.Mixed
  },
  newValue: {
    type: mongoose.Schema.Types.Mixed
  },
  changes: [{
    field: String,
    oldValue: mongoose.Schema.Types.Mixed,
    newValue: mongoose.Schema.Types.Mixed
  }],
  source: {
    type: String,
    enum: ['WEB', 'API', 'SYSTEM', 'BATCH'],
    default: 'WEB'
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  },
  notes: {
    type: String
  }
}, {
  timestamps: true,
  // Make audit logs immutable
  strict: true
});

// Prevent updates and deletes
auditLogSchema.pre('findOneAndUpdate', function() {
  throw new Error('Audit logs are immutable');
});

auditLogSchema.pre('findOneAndDelete', function() {
  throw new Error('Audit logs cannot be deleted');
});

auditLogSchema.pre('updateOne', function() {
  throw new Error('Audit logs are immutable');
});

auditLogSchema.pre('deleteOne', function() {
  throw new Error('Audit logs cannot be deleted');
});

// Indexes for efficient queries
auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
auditLogSchema.index({ performedBy: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
