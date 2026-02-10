const express = require('express');
const router = express.Router();
const {
  getAuditLogs,
  getAuditTimeline,
  getAuditStatistics
} = require('../controllers/auditController');
const { protect, authorize } = require('../middleware/auth');

// Get audit logs (admin only)
router.get(
  '/logs',
  protect,
  authorize('admin'),
  getAuditLogs
);

// Get audit timeline for a specific entity
router.get(
  '/timeline/:entityType/:entityId',
  protect,
  getAuditTimeline
);

// Get audit statistics (admin only)
router.get(
  '/statistics',
  protect,
  authorize('admin'),
  getAuditStatistics
);

module.exports = router;
