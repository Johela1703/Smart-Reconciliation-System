const express = require('express');
const router = express.Router();
const {
  uploadFile,
  setColumnMapping,
  getUploadJobStatus,
  getAllUploadJobs
} = require('../controllers/uploadController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

// All routes are protected and require analyst or admin role
router.post(
  '/file',
  protect,
  authorize('admin', 'analyst'),
  upload.single('file'),
  uploadFile
);

router.post(
  '/mapping',
  protect,
  authorize('admin', 'analyst'),
  setColumnMapping
);

router.get(
  '/job/:id',
  protect,
  getUploadJobStatus
);

router.get(
  '/jobs',
  protect,
  getAllUploadJobs
);

module.exports = router;
