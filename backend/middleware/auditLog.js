const AuditLog = require('../models/AuditLog');

// Audit trail middleware
exports.auditLog = (action, entityType) => {
  return async (req, res, next) => {
    // Store original send function
    const originalSend = res.send;
    
    // Override send function to capture response
    res.send = function(data) {
      // Only log successful operations
      if (res.statusCode >= 200 && res.statusCode < 300) {
        // Create audit log asynchronously (don't block response)
        createAuditLog(req, action, entityType, data).catch(err => {
          console.error('Audit log creation failed:', err);
        });
      }
      
      // Call original send
      originalSend.call(this, data);
    };
    
    next();
  };
};

// Create audit log entry
async function createAuditLog(req, action, entityType, responseData) {
  try {
    const auditData = {
      entityType,
      action,
      performedBy: req.user?._id,
      source: 'WEB',
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('user-agent')
    };

    // Extract entity ID from response or request
    if (req.body?.entityId) {
      auditData.entityId = req.body.entityId;
    } else if (req.params?.id) {
      auditData.entityId = req.params.id;
    }

    // Capture old and new values for updates
    if (action === 'UPDATE') {
      auditData.oldValue = req.body.oldValue;
      auditData.newValue = req.body.newValue;
      auditData.changes = req.body.changes;
    }

    // Extract notes if provided
    if (req.body?.notes) {
      auditData.notes = req.body.notes;
    }

    await AuditLog.create(auditData);
  } catch (error) {
    console.error('Failed to create audit log:', error);
  }
}

// Manual audit log creation
exports.createAuditLog = async (data) => {
  try {
    return await AuditLog.create(data);
  } catch (error) {
    console.error('Failed to create audit log:', error);
    throw error;
  }
};
