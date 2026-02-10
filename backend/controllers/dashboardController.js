const UploadJob = require('../models/UploadJob');
const Record = require('../models/Record');
const ReconciliationResult = require('../models/ReconciliationResult');
const User = require('../models/User');

// Get dashboard summary
exports.getDashboardSummary = async (req, res, next) => {
  try {
    const { startDate, endDate, uploadedBy, status } = req.query;

    // Build query filters
    const uploadJobQuery = {};
    
    if (startDate || endDate) {
      uploadJobQuery.createdAt = {};
      if (startDate) uploadJobQuery.createdAt.$gte = new Date(startDate);
      if (endDate) uploadJobQuery.createdAt.$lte = new Date(endDate);
    }

    if (uploadedBy) {
      uploadJobQuery.uploadedBy = uploadedBy;
    }

    if (status) {
      uploadJobQuery.status = status;
    }

    // Role-based filtering
    if (req.user.role !== 'admin') {
      uploadJobQuery.uploadedBy = req.user._id;
    }

    // Get upload jobs matching filters
    const uploadJobs = await UploadJob.find(uploadJobQuery);
    const uploadJobIds = uploadJobs.map(job => job._id);

    // Calculate totals
    const totalRecordsUploaded = uploadJobs.reduce((sum, job) => sum + job.totalRecords, 0);
    const matchedRecords = uploadJobs.reduce((sum, job) => sum + job.matchedRecords, 0);
    const unmatchedRecords = uploadJobs.reduce((sum, job) => sum + job.unmatchedRecords, 0);
    const partiallyMatchedRecords = uploadJobs.reduce((sum, job) => sum + job.partiallyMatchedRecords, 0);
    const duplicateRecords = uploadJobs.reduce((sum, job) => sum + job.duplicateRecords, 0);

    // Calculate accuracy
    const processedRecords = matchedRecords + unmatchedRecords + partiallyMatchedRecords + duplicateRecords;
    const accuracyPercentage = processedRecords > 0 
      ? ((matchedRecords / processedRecords) * 100).toFixed(2) 
      : 0;

    // Get status distribution
    const statusDistribution = await UploadJob.aggregate([
      { $match: uploadJobQuery },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get reconciliation status distribution
    const reconciliationQuery = uploadJobIds.length > 0 
      ? { uploadJobId: { $in: uploadJobIds } } 
      : {};

    const reconciliationDistribution = await ReconciliationResult.aggregate([
      { $match: reconciliationQuery },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get recent uploads
    const recentUploads = await UploadJob.find(uploadJobQuery)
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);

    // Get top uploaders
    const topUploaders = await UploadJob.aggregate([
      { $match: uploadJobQuery },
      {
        $group: {
          _id: '$uploadedBy',
          uploadCount: { $sum: 1 },
          totalRecords: { $sum: '$totalRecords' }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      {
        $unwind: '$user'
      },
      {
        $project: {
          userId: '$_id',
          userName: '$user.name',
          userEmail: '$user.email',
          uploadCount: 1,
          totalRecords: 1,
          _id: 0
        }
      },
      {
        $sort: { uploadCount: -1 }
      },
      {
        $limit: 5
      }
    ]);

    res.status(200).json({
      success: true,
      summary: {
        totalRecordsUploaded,
        matchedRecords,
        unmatchedRecords,
        partiallyMatchedRecords,
        duplicateRecords,
        accuracyPercentage: parseFloat(accuracyPercentage),
        totalUploads: uploadJobs.length
      },
      charts: {
        statusDistribution,
        reconciliationDistribution
      },
      recentUploads,
      topUploaders
    });
  } catch (error) {
    next(error);
  }
};

// Get reconciliation trends
exports.getReconciliationTrends = async (req, res, next) => {
  try {
    const { period = '7d' } = req.query;

    // Calculate date range
    let daysBack = 7;
    if (period === '30d') daysBack = 30;
    if (period === '90d') daysBack = 90;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysBack);

    const uploadJobQuery = {
      createdAt: { $gte: startDate }
    };

    // Role-based filtering
    if (req.user.role !== 'admin') {
      uploadJobQuery.uploadedBy = req.user._id;
    }

    // Aggregate by date
    const trends = await UploadJob.aggregate([
      { $match: uploadJobQuery },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          uploads: { $sum: 1 },
          totalRecords: { $sum: '$totalRecords' },
          matched: { $sum: '$matchedRecords' },
          unmatched: { $sum: '$unmatchedRecords' },
          partiallyMatched: { $sum: '$partiallyMatchedRecords' },
          duplicate: { $sum: '$duplicateRecords' }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    res.status(200).json({
      success: true,
      period,
      trends
    });
  } catch (error) {
    next(error);
  }
};

// Get system statistics (Admin only)
exports.getSystemStatistics = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const totalUploadJobs = await UploadJob.countDocuments();
    const totalRecords = await Record.countDocuments();
    const totalReconciliations = await ReconciliationResult.countDocuments();

    // Users by role
    const usersByRole = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    // Storage statistics
    const storageStats = await UploadJob.aggregate([
      {
        $group: {
          _id: null,
          totalFiles: { $sum: 1 },
          totalRecords: { $sum: '$totalRecords' }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      statistics: {
        users: {
          total: totalUsers,
          active: activeUsers,
          byRole: usersByRole
        },
        data: {
          uploadJobs: totalUploadJobs,
          records: totalRecords,
          reconciliations: totalReconciliations
        },
        storage: storageStats[0] || { totalFiles: 0, totalRecords: 0 }
      }
    });
  } catch (error) {
    next(error);
  }
};
