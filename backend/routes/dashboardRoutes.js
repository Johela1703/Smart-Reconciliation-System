const express = require('express');
const router = express.Router();
const {
  getDashboardSummary,
  getReconciliationTrends,
  getSystemStatistics
} = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/auth');

// Get dashboard summary
router.get(
  '/summary',
  protect,
  getDashboardSummary
);

// Get reconciliation trends
router.get(
  '/trends',
  protect,
  getReconciliationTrends
);

// Get system statistics (admin only)
router.get(
  '/statistics',
  protect,
  authorize('admin'),
  getSystemStatistics
);

module.exports = router;
