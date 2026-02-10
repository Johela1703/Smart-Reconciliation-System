const Record = require('../models/Record');
const ReconciliationResult = require('../models/ReconciliationResult');
const UploadJob = require('../models/UploadJob');
const reconciliationRules = require('../config/reconciliationRules');
const { createAuditLog } = require('../middleware/auditLog');

// Main reconciliation process
exports.processReconciliation = async (uploadJobId) => {
  try {
    const uploadJob = await UploadJob.findById(uploadJobId);
    if (!uploadJob) {
      throw new Error('Upload job not found');
    }

    // Get all uploaded records for this job
    const uploadedRecords = await Record.find({
      uploadJobId,
      recordType: 'UPLOADED'
    });

    // Get all system records (you may filter by date range or other criteria)
    const systemRecords = await Record.find({
      recordType: 'SYSTEM'
    });

    const results = {
      matched: 0,
      partiallyMatched: 0,
      notMatched: 0,
      duplicate: 0
    };

    // Track processed transaction IDs to detect duplicates
    const processedTransactionIds = new Map();

    for (const uploadedRecord of uploadedRecords) {
      // Check for duplicates within uploaded records
      if (processedTransactionIds.has(uploadedRecord.transactionId)) {
        const duplicateOf = processedTransactionIds.get(uploadedRecord.transactionId);
        
        await ReconciliationResult.create({
          uploadJobId,
          uploadedRecordId: uploadedRecord._id,
          status: 'DUPLICATE',
          matchScore: 0,
          duplicateOf: [duplicateOf]
        });
        
        results.duplicate++;
        continue;
      }

      processedTransactionIds.set(uploadedRecord.transactionId, uploadedRecord._id);

      // Try to find matching system record
      let bestMatch = null;
      let highestScore = 0;

      for (const systemRecord of systemRecords) {
        const matchResult = reconciliationRules.calculateMatchScore(
          systemRecord,
          uploadedRecord
        );

        if (matchResult.score > highestScore) {
          highestScore = matchResult.score;
          bestMatch = {
            systemRecord,
            matchResult
          };
        }
      }

      // Create reconciliation result
      if (bestMatch && highestScore === 100) {
        // Exact match
        await ReconciliationResult.create({
          uploadJobId,
          uploadedRecordId: uploadedRecord._id,
          systemRecordId: bestMatch.systemRecord._id,
          status: 'MATCHED',
          matchScore: highestScore,
          matchDetails: bestMatch.matchResult.details
        });
        results.matched++;
      } else if (bestMatch && highestScore >= 75) {
        // Partial match
        const mismatchedFields = [];
        
        if (Math.abs(bestMatch.systemRecord.amount - uploadedRecord.amount) > 0.01) {
          mismatchedFields.push({
            field: 'amount',
            systemValue: bestMatch.systemRecord.amount,
            uploadedValue: uploadedRecord.amount,
            variance: ((Math.abs(bestMatch.systemRecord.amount - uploadedRecord.amount) / bestMatch.systemRecord.amount) * 100).toFixed(2) + '%'
          });
        }

        await ReconciliationResult.create({
          uploadJobId,
          uploadedRecordId: uploadedRecord._id,
          systemRecordId: bestMatch.systemRecord._id,
          status: 'PARTIALLY_MATCHED',
          matchScore: highestScore,
          mismatchedFields,
          matchDetails: bestMatch.matchResult.details
        });
        results.partiallyMatched++;
      } else {
        // No match found
        await ReconciliationResult.create({
          uploadJobId,
          uploadedRecordId: uploadedRecord._id,
          status: 'NOT_MATCHED',
          matchScore: 0
        });
        results.notMatched++;
      }
    }

    // Update upload job statistics
    await UploadJob.findByIdAndUpdate(uploadJobId, {
      matchedRecords: results.matched,
      partiallyMatchedRecords: results.partiallyMatched,
      unmatchedRecords: results.notMatched,
      duplicateRecords: results.duplicate
    });

    return results;
  } catch (error) {
    console.error('Reconciliation processing error:', error);
    throw error;
  }
};

// Get reconciliation results
exports.getReconciliationResults = async (req, res, next) => {
  try {
    const { uploadJobId, status, page = 1, limit = 50 } = req.query;

    const query = {};
    
    if (uploadJobId) {
      query.uploadJobId = uploadJobId;
    }
    
    if (status) {
      query.status = status;
    }

    const skip = (page - 1) * limit;

    const results = await ReconciliationResult.find(query)
      .populate('uploadedRecordId')
      .populate('systemRecordId')
      .populate('resolvedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await ReconciliationResult.countDocuments(query);

    res.status(200).json({
      success: true,
      count: results.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      results
    });
  } catch (error) {
    next(error);
  }
};

// Get single reconciliation result
exports.getReconciliationResult = async (req, res, next) => {
  try {
    const result = await ReconciliationResult.findById(req.params.id)
      .populate('uploadedRecordId')
      .populate('systemRecordId')
      .populate('resolvedBy', 'name email');

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Reconciliation result not found'
      });
    }

    res.status(200).json({
      success: true,
      result
    });
  } catch (error) {
    next(error);
  }
};

// Manual correction/resolution
exports.manualResolve = async (req, res, next) => {
  try {
    const { resultId, systemRecordId, notes } = req.body;

    const result = await ReconciliationResult.findById(resultId);
    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Reconciliation result not found'
      });
    }

    const oldValue = {
      status: result.status,
      systemRecordId: result.systemRecordId,
      manuallyResolved: result.manuallyResolved
    };

    // Update result
    result.systemRecordId = systemRecordId;
    result.status = 'MATCHED';
    result.manuallyResolved = true;
    result.resolvedBy = req.user._id;
    result.resolvedAt = new Date();
    result.resolutionNotes = notes;
    await result.save();

    // Create audit log
    await createAuditLog({
      entityType: 'ReconciliationResult',
      entityId: result._id,
      action: 'RESOLVE',
      performedBy: req.user._id,
      source: 'WEB',
      oldValue,
      newValue: {
        status: result.status,
        systemRecordId: result.systemRecordId,
        manuallyResolved: result.manuallyResolved
      },
      notes
    });

    // Update upload job statistics
    const uploadJob = await UploadJob.findById(result.uploadJobId);
    if (uploadJob) {
      if (oldValue.status === 'NOT_MATCHED') {
        uploadJob.unmatchedRecords = Math.max(0, uploadJob.unmatchedRecords - 1);
      } else if (oldValue.status === 'PARTIALLY_MATCHED') {
        uploadJob.partiallyMatchedRecords = Math.max(0, uploadJob.partiallyMatchedRecords - 1);
      }
      uploadJob.matchedRecords += 1;
      await uploadJob.save();
    }

    res.status(200).json({
      success: true,
      message: 'Reconciliation result resolved manually',
      result
    });
  } catch (error) {
    next(error);
  }
};

// Update record manually
exports.updateRecord = async (req, res, next) => {
  try {
    const { recordId, updates } = req.body;

    const record = await Record.findById(recordId);
    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Record not found'
      });
    }

    const oldValue = { ...record.toObject() };
    const changes = [];

    // Update allowed fields
    if (updates.amount !== undefined) {
      changes.push({
        field: 'amount',
        oldValue: record.amount,
        newValue: updates.amount
      });
      record.amount = updates.amount;
    }

    if (updates.referenceNumber !== undefined) {
      changes.push({
        field: 'referenceNumber',
        oldValue: record.referenceNumber,
        newValue: updates.referenceNumber
      });
      record.referenceNumber = updates.referenceNumber;
    }

    if (updates.transactionDate !== undefined) {
      changes.push({
        field: 'transactionDate',
        oldValue: record.transactionDate,
        newValue: updates.transactionDate
      });
      record.transactionDate = new Date(updates.transactionDate);
    }

    await record.save();

    // Create audit log
    await createAuditLog({
      entityType: 'Record',
      entityId: record._id,
      action: 'UPDATE',
      performedBy: req.user._id,
      source: 'WEB',
      oldValue,
      newValue: record.toObject(),
      changes
    });

    res.status(200).json({
      success: true,
      message: 'Record updated successfully',
      record
    });
  } catch (error) {
    next(error);
  }
};

// Trigger re-reconciliation
exports.reReconcile = async (req, res, next) => {
  try {
    const { uploadJobId } = req.params;

    const uploadJob = await UploadJob.findById(uploadJobId);
    if (!uploadJob) {
      return res.status(404).json({
        success: false,
        message: 'Upload job not found'
      });
    }

    // Delete existing reconciliation results
    await ReconciliationResult.deleteMany({ uploadJobId });

    // Reset statistics
    uploadJob.matchedRecords = 0;
    uploadJob.unmatchedRecords = 0;
    uploadJob.partiallyMatchedRecords = 0;
    uploadJob.duplicateRecords = 0;
    await uploadJob.save();

    // Start reconciliation
    processReconciliation(uploadJobId).catch(err => {
      console.error('Re-reconciliation error:', err);
    });

    res.status(200).json({
      success: true,
      message: 'Re-reconciliation started'
    });
  } catch (error) {
    next(error);
  }
};
