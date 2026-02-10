const express = require('express');
const router = express.Router();
const {
  getReconciliationResults,
  getReconciliationResult,
  manualResolve,
  updateRecord,
  reReconcile
} = require('../controllers/reconciliationController');
const { protect, authorize } = require('../middleware/auth');

// Get all reconciliation results
router.get(
  '/results',
  protect,
  getReconciliationResults
);

// Get single reconciliation result
router.get(
  '/result/:id',
  protect,
  getReconciliationResult
);

// Manual resolution (analyst and admin only)
router.post(
  '/resolve',
  protect,
  authorize('admin', 'analyst'),
  manualResolve
);

// Update record (analyst and admin only)
router.put(
  '/record',
  protect,
  authorize('admin', 'analyst'),
  updateRecord
);

// Re-reconcile (admin only)
router.post(
  '/re-reconcile/:uploadJobId',
  protect,
  authorize('admin'),
  reReconcile
);

module.exports = router;
