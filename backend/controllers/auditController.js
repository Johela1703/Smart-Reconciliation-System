const AuditLog = require('../models/AuditLog');

// Get audit logs
exports.getAuditLogs = async (req, res, next) => {
  try {
    const { 
      entityType, 
      entityId, 
      action, 
      performedBy,
      startDate,
      endDate,
      page = 1, 
      limit = 50 
    } = req.query;

    const query = {};

    if (entityType) {
      query.entityType = entityType;
    }

    if (entityId) {
      query.entityId = entityId;
    }

    if (action) {
      query.action = action;
    }

    if (performedBy) {
      query.performedBy = performedBy;
    }

    // Date range filter
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    const auditLogs = await AuditLog.find(query)
      .populate('performedBy', 'name email role')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await AuditLog.countDocuments(query);

    res.status(200).json({
      success: true,
      count: auditLogs.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      auditLogs
    });
  } catch (error) {
    next(error);
  }
};

// Get audit timeline for a specific entity
exports.getAuditTimeline = async (req, res, next) => {
  try {
    const { entityType, entityId } = req.params;

    const auditLogs = await AuditLog.find({
      entityType,
      entityId
    })
      .populate('performedBy', 'name email role')
      .sort({ createdAt: 1 }); // Chronological order

    res.status(200).json({
      success: true,
      count: auditLogs.length,
      timeline: auditLogs
    });
  } catch (error) {
    next(error);
  }
};

// Get audit statistics
exports.getAuditStatistics = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
    }

    // Aggregate by action type
    const actionStats = await AuditLog.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          action: '$_id',
          count: 1,
          _id: 0
        }
      }
    ]);

    // Aggregate by user
    const userStats = await AuditLog.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$performedBy',
          count: { $sum: 1 }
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
          count: 1,
          _id: 0
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      }
    ]);

    // Aggregate by entity type
    const entityStats = await AuditLog.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$entityType',
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          entityType: '$_id',
          count: 1,
          _id: 0
        }
      }
    ]);

    // Total audit logs
    const totalLogs = await AuditLog.countDocuments(dateFilter);

    res.status(200).json({
      success: true,
      statistics: {
        total: totalLogs,
        byAction: actionStats,
        byUser: userStats,
        byEntityType: entityStats
      }
    });
  } catch (error) {
    next(error);
  }
};
