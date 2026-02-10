const fs = require('fs');
const crypto = require('crypto');
const csv = require('csv-parser');
const xlsx = require('xlsx');
const UploadJob = require('../models/UploadJob');
const Record = require('../models/Record');
const { createAuditLog } = require('../middleware/auditLog');
const { processReconciliation } = require('./reconciliationController');

// Calculate file hash for idempotency
const calculateFileHash = (filePath) => {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    
    stream.on('data', (data) => hash.update(data));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
};

// Upload file
exports.uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const fileHash = await calculateFileHash(req.file.path);
    
    // Check for duplicate upload (idempotency)
    const existingJob = await UploadJob.findOne({
      fileHash,
      uploadedBy: req.user._id
    });

    if (existingJob) {
      // Delete the newly uploaded file
      fs.unlinkSync(req.file.path);
      
      return res.status(200).json({
        success: true,
        message: 'File already uploaded. Returning existing job.',
        uploadJob: existingJob,
        isDuplicate: true
      });
    }

    // Parse file to get preview data
    const previewData = await parseFilePreview(req.file.path, req.file.mimetype);

    // Create upload job
    const uploadJob = await UploadJob.create({
      fileName: req.file.originalname,
      fileHash,
      filePath: req.file.path,
      uploadedBy: req.user._id,
      status: 'PENDING',
      totalRecords: previewData.totalRows,
      columnMapping: new Map() // Will be set in next step
    });

    // Create audit log
    await createAuditLog({
      entityType: 'UploadJob',
      entityId: uploadJob._id,
      action: 'UPLOAD',
      performedBy: req.user._id,
      source: 'WEB'
    });

    res.status(201).json({
      success: true,
      message: 'File uploaded successfully',
      uploadJob,
      preview: {
        columns: previewData.columns,
        rows: previewData.rows,
        totalRows: previewData.totalRows
      }
    });
  } catch (error) {
    // Clean up file on error
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};

// Set column mapping and start processing
exports.setColumnMapping = async (req, res, next) => {
  try {
    const { uploadJobId, columnMapping } = req.body;

    const uploadJob = await UploadJob.findById(uploadJobId);
    if (!uploadJob) {
      return res.status(404).json({
        success: false,
        message: 'Upload job not found'
      });
    }

    // Verify required fields are mapped
    const requiredFields = ['transactionId', 'amount', 'referenceNumber', 'date'];
    const mappedFields = Object.values(columnMapping);
    
    const missingFields = requiredFields.filter(field => !mappedFields.includes(field));
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required field mappings: ${missingFields.join(', ')}`
      });
    }

    // Update column mapping
    uploadJob.columnMapping = new Map(Object.entries(columnMapping));
    uploadJob.status = 'PROCESSING';
    uploadJob.processingStartedAt = new Date();
    await uploadJob.save();

    // Start async processing (don't wait for completion)
    processUploadedFile(uploadJob._id, req.user._id).catch(err => {
      console.error('File processing error:', err);
    });

    res.status(200).json({
      success: true,
      message: 'Processing started',
      uploadJob
    });
  } catch (error) {
    next(error);
  }
};

// Get upload job status
exports.getUploadJobStatus = async (req, res, next) => {
  try {
    const uploadJob = await UploadJob.findById(req.params.id)
      .populate('uploadedBy', 'name email');

    if (!uploadJob) {
      return res.status(404).json({
        success: false,
        message: 'Upload job not found'
      });
    }

    res.status(200).json({
      success: true,
      uploadJob
    });
  } catch (error) {
    next(error);
  }
};

// Get all upload jobs
exports.getAllUploadJobs = async (req, res, next) => {
  try {
    const { status, startDate, endDate, page = 1, limit = 10 } = req.query;
    
    const query = {};
    
    // Filter by status
    if (status) {
      query.status = status;
    }
    
    // Filter by date range
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }
    
    // Role-based filtering
    if (req.user.role !== 'admin') {
      query.uploadedBy = req.user._id;
    }

    const skip = (page - 1) * limit;
    
    const uploadJobs = await UploadJob.find(query)
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await UploadJob.countDocuments(query);

    res.status(200).json({
      success: true,
      count: uploadJobs.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      uploadJobs
    });
  } catch (error) {
    next(error);
  }
};

// Helper: Parse file preview (first 20 rows)
async function parseFilePreview(filePath, mimetype) {
  if (mimetype === 'text/csv' || filePath.endsWith('.csv')) {
    return parseCSVPreview(filePath);
  } else {
    return parseExcelPreview(filePath);
  }
}

// Parse CSV preview
function parseCSVPreview(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    let columns = [];
    let totalRows = 0;

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('headers', (headers) => {
        columns = headers;
      })
      .on('data', (row) => {
        if (rows.length < 20) {
          rows.push(row);
        }
        totalRows++;
      })
      .on('end', () => {
        resolve({ columns, rows, totalRows });
      })
      .on('error', reject);
  });
}

// Parse Excel preview
function parseExcelPreview(filePath) {
  try {
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = xlsx.utils.sheet_to_json(worksheet);
    
    const columns = jsonData.length > 0 ? Object.keys(jsonData[0]) : [];
    const rows = jsonData.slice(0, 20);
    const totalRows = jsonData.length;

    return { columns, rows, totalRows };
  } catch (error) {
    throw new Error('Failed to parse Excel file: ' + error.message);
  }
}

// Helper: Process uploaded file asynchronously
async function processUploadedFile(uploadJobId, userId) {
  try {
    const uploadJob = await UploadJob.findById(uploadJobId);
    if (!uploadJob) return;

    // Parse entire file
    const allRecords = await parseEntireFile(uploadJob.filePath, uploadJob.fileName);
    
    // Transform records based on column mapping
    const transformedRecords = allRecords.map(record => {
      const transformed = {
        uploadJobId: uploadJob._id,
        recordType: 'UPLOADED',
        additionalData: new Map()
      };

      // Map columns
      for (const [sourceColumn, targetField] of uploadJob.columnMapping) {
        const value = record[sourceColumn];
        
        if (targetField === 'transactionId') {
          transformed.transactionId = String(value);
        } else if (targetField === 'amount') {
          transformed.amount = parseFloat(value);
        } else if (targetField === 'referenceNumber') {
          transformed.referenceNumber = String(value);
        } else if (targetField === 'date') {
          transformed.transactionDate = new Date(value);
        } else {
          transformed.additionalData.set(targetField, value);
        }
      }

      return transformed;
    });

    // Batch insert records
    const insertedRecords = await Record.insertMany(transformedRecords);
    
    // Update upload job
    uploadJob.processedRecords = insertedRecords.length;
    uploadJob.status = 'COMPLETED';
    uploadJob.processingCompletedAt = new Date();
    await uploadJob.save();

    // Trigger reconciliation
    await processReconciliation(uploadJobId);

  } catch (error) {
    console.error('File processing failed:', error);
    
    const uploadJob = await UploadJob.findById(uploadJobId);
    if (uploadJob) {
      uploadJob.status = 'FAILED';
      uploadJob.errorMessage = error.message;
      uploadJob.processingCompletedAt = new Date();
      await uploadJob.save();
    }
  }
}

// Parse entire file
async function parseEntireFile(filePath, fileName) {
  if (fileName.endsWith('.csv')) {
    return parseEntireCSV(filePath);
  } else {
    return parseEntireExcel(filePath);
  }
}

// Parse entire CSV
function parseEntireCSV(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => rows.push(row))
      .on('end', () => resolve(rows))
      .on('error', reject);
  });
}

// Parse entire Excel
function parseEntireExcel(filePath) {
  try {
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    return xlsx.utils.sheet_to_json(worksheet);
  } catch (error) {
    throw new Error('Failed to parse Excel file: ' + error.message);
  }
}
