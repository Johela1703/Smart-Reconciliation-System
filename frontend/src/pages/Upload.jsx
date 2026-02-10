import { useState } from 'react';
import { toast } from 'react-toastify';
import { uploadAPI } from '../services/api';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

const Upload = () => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploadJob, setUploadJob] = useState(null);
  const [columnMapping, setColumnMapping] = useState({});
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Upload, 2: Mapping, 3: Processing

  const requiredFields = ['transactionId', 'amount', 'referenceNumber', 'date'];

  const handleFileSelect = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    const validTypes = ['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
    if (!validTypes.includes(selectedFile.type) && !selectedFile.name.match(/\.(csv|xlsx|xls)$/)) {
      toast.error('Please upload a CSV or Excel file');
      return;
    }

    setFile(selectedFile);
    
    // Parse file for preview
    try {
      const filePreview = await parseFileForPreview(selectedFile);
      setPreview(filePreview);
      
      // Initialize column mapping with detected columns
      const initialMapping = {};
      filePreview.columns.forEach(col => {
        const lowerCol = col.toLowerCase();
        if (lowerCol.includes('transaction') && lowerCol.includes('id')) {
          initialMapping[col] = 'transactionId';
        } else if (lowerCol.includes('amount')) {
          initialMapping[col] = 'amount';
        } else if (lowerCol.includes('reference')) {
          initialMapping[col] = 'referenceNumber';
        } else if (lowerCol.includes('date')) {
          initialMapping[col] = 'date';
        }
      });
      setColumnMapping(initialMapping);
    } catch (error) {
      toast.error('Failed to parse file');
      setFile(null);
    }
  };

  const parseFileForPreview = (file) => {
    return new Promise((resolve, reject) => {
      const fileExtension = file.name.split('.').pop().toLowerCase();

      if (fileExtension === 'csv') {
        Papa.parse(file, {
          header: true,
          preview: 20,
          complete: (results) => {
            resolve({
              columns: results.meta.fields,
              rows: results.data,
              totalRows: results.data.length
            });
          },
          error: reject
        });
      } else {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
            
            const headers = jsonData[0];
            const rows = jsonData.slice(1, 21).map(row => {
              const obj = {};
              headers.forEach((header, index) => {
                obj[header] = row[index];
              });
              return obj;
            });

            resolve({
              columns: headers,
              rows: rows,
              totalRows: jsonData.length - 1
            });
          } catch (error) {
            reject(error);
          }
        };
        reader.readAsArrayBuffer(file);
      }
    });
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('Please select a file');
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await uploadAPI.uploadFile(formData);
      setUploadJob(response.data.uploadJob);
      
      if (response.data.isDuplicate) {
        toast.info('This file has already been uploaded before');
        setStep(3);
      } else {
        toast.success('File uploaded successfully');
        setStep(2);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const handleMappingSubmit = async () => {
    // Validate required fields are mapped
    const mappedFields = Object.values(columnMapping);
    const missingFields = requiredFields.filter(field => !mappedFields.includes(field));
    
    if (missingFields.length > 0) {
      toast.error(`Please map required fields: ${missingFields.join(', ')}`);
      return;
    }

    setLoading(true);

    try {
      await uploadAPI.setColumnMapping({
        uploadJobId: uploadJob._id,
        columnMapping
      });
      toast.success('Processing started');
      setStep(3);
      
      // Poll for status
      pollJobStatus(uploadJob._id);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to start processing');
    } finally {
      setLoading(false);
    }
  };

  const pollJobStatus = async (jobId) => {
    const interval = setInterval(async () => {
      try {
        const response = await uploadAPI.getUploadJobStatus(jobId);
        const job = response.data.uploadJob;
        
        setUploadJob(job);
        
        if (job.status === 'COMPLETED' || job.status === 'FAILED') {
          clearInterval(interval);
          if (job.status === 'COMPLETED') {
            toast.success('Processing completed successfully');
          } else {
            toast.error('Processing failed: ' + job.errorMessage);
          }
        }
      } catch (error) {
        clearInterval(interval);
      }
    }, 3000);
  };

  const resetUpload = () => {
    setFile(null);
    setPreview(null);
    setUploadJob(null);
    setColumnMapping({});
    setStep(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Upload File</h1>
        {step > 1 && (
          <button onClick={resetUpload} className="btn-secondary text-sm">
            Upload New File
          </button>
        )}
      </div>

      {/* Step Indicator */}
      <div className="flex items-center justify-center space-x-4">
        <div className={`flex items-center ${step >= 1 ? 'text-primary-600' : 'text-gray-400'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 1 ? 'bg-primary-600 text-white' : 'bg-gray-200'}`}>
            1
          </div>
          <span className="ml-2 font-medium">Upload</span>
        </div>
        <div className="w-16 h-0.5 bg-gray-300" />
        <div className={`flex items-center ${step >= 2 ? 'text-primary-600' : 'text-gray-400'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 2 ? 'bg-primary-600 text-white' : 'bg-gray-200'}`}>
            2
          </div>
          <span className="ml-2 font-medium">Mapping</span>
        </div>
        <div className="w-16 h-0.5 bg-gray-300" />
        <div className={`flex items-center ${step >= 3 ? 'text-primary-600' : 'text-gray-400'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 3 ? 'bg-primary-600 text-white' : 'bg-gray-200'}`}>
            3
          </div>
          <span className="ml-2 font-medium">Processing</span>
        </div>
      </div>

      {/* Step 1: File Upload */}
      {step === 1 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Select File</h3>
          
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileSelect}
              className="hidden"
              id="file-upload"
            />
            <label htmlFor="file-upload" className="cursor-pointer">
              <div className="text-6xl mb-4">📁</div>
              <p className="text-lg font-medium text-gray-700 mb-2">
                {file ? file.name : 'Choose a CSV or Excel file'}
              </p>
              <p className="text-sm text-gray-500">or drag and drop</p>
            </label>
          </div>

          {preview && (
            <div className="mt-6">
              <h4 className="text-md font-semibold mb-3">Preview (First 20 rows)</h4>
              <p className="text-sm text-gray-600 mb-4">Total rows: {preview.totalRows}</p>
              
              <div className="overflow-x-auto border rounded-lg">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {preview.columns.map((col, idx) => (
                        <th key={idx} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {preview.rows.slice(0, 10).map((row, rowIdx) => (
                      <tr key={rowIdx}>
                        {preview.columns.map((col, colIdx) => (
                          <td key={colIdx} className="px-4 py-2 text-sm text-gray-900 whitespace-nowrap">
                            {row[col]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                onClick={handleUpload}
                disabled={loading}
                className="mt-6 btn-primary disabled:opacity-50"
              >
                {loading ? 'Uploading...' : 'Continue to Mapping'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Step 2: Column Mapping */}
      {step === 2 && preview && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Map Columns</h3>
          <p className="text-sm text-gray-600 mb-6">
            Map your file columns to the required system fields
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {preview.columns.map((col) => (
              <div key={col} className="flex items-center space-x-4">
                <div className="flex-1">
                  <label className="label">{col}</label>
                </div>
                <div className="flex-1">
                  <select
                    className="input"
                    value={columnMapping[col] || ''}
                    onChange={(e) => setColumnMapping({ ...columnMapping, [col]: e.target.value })}
                  >
                    <option value="">-- Select Field --</option>
                    <option value="transactionId">Transaction ID *</option>
                    <option value="amount">Amount *</option>
                    <option value="referenceNumber">Reference Number *</option>
                    <option value="date">Date *</option>
                    <option value="description">Description</option>
                    <option value="status">Status</option>
                  </select>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-between">
            <button onClick={() => setStep(1)} className="btn-secondary">
              Back
            </button>
            <button
              onClick={handleMappingSubmit}
              disabled={loading}
              className="btn-primary disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Start Processing'}
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Processing Status */}
      {step === 3 && uploadJob && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Processing Status</h3>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-700">Status:</span>
              <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                uploadJob.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                uploadJob.status === 'PROCESSING' ? 'bg-yellow-100 text-yellow-800' :
                uploadJob.status === 'FAILED' ? 'bg-red-100 text-red-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {uploadJob.status}
              </span>
            </div>

            {uploadJob.status === 'PROCESSING' && (
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div
                  className="bg-primary-600 h-2.5 rounded-full transition-all duration-500"
                  style={{ width: `${(uploadJob.processedRecords / uploadJob.totalRecords) * 100}%` }}
                />
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Total Records</p>
                <p className="text-2xl font-bold text-blue-600">{uploadJob.totalRecords}</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Matched</p>
                <p className="text-2xl font-bold text-green-600">{uploadJob.matchedRecords}</p>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Unmatched</p>
                <p className="text-2xl font-bold text-yellow-600">{uploadJob.unmatchedRecords}</p>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Duplicates</p>
                <p className="text-2xl font-bold text-purple-600">{uploadJob.duplicateRecords}</p>
              </div>
            </div>

            {uploadJob.status === 'COMPLETED' && (
              <div className="mt-6">
                <a href="/reconciliation" className="btn-primary inline-block">
                  View Reconciliation Results
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Upload;
