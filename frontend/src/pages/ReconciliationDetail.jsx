import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { reconciliationAPI, auditAPI } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { format } from 'date-fns';

const ReconciliationDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [result, setResult] = useState(null);
  const [auditTimeline, setAuditTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState('');

  useEffect(() => {
    fetchReconciliationResult();
    fetchAuditTimeline();
  }, [id]);

  const fetchReconciliationResult = async () => {
    try {
      setLoading(true);
      const response = await reconciliationAPI.getResult(id);
      setResult(response.data.result);
    } catch (error) {
      toast.error('Failed to load reconciliation result');
      navigate('/reconciliation');
    } finally {
      setLoading(false);
    }
  };

  const fetchAuditTimeline = async () => {
    try {
      const response = await auditAPI.getTimeline('ReconciliationResult', id);
      setAuditTimeline(response.data.timeline);
    } catch (error) {
      console.error('Failed to load audit timeline', error);
    }
  };

  const handleManualResolve = async () => {
    if (!resolutionNotes.trim()) {
      toast.error('Please provide resolution notes');
      return;
    }

    try {
      await reconciliationAPI.manualResolve({
        resultId: result._id,
        systemRecordId: result.systemRecordId?._id,
        notes: resolutionNotes
      });
      toast.success('Reconciliation resolved successfully');
      fetchReconciliationResult();
      fetchAuditTimeline();
      setEditMode(false);
      setResolutionNotes('');
    } catch (error) {
      toast.error('Failed to resolve reconciliation');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  const canEdit = ['admin', 'analyst'].includes(user?.role);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Reconciliation Details</h1>
        <button onClick={() => navigate('/reconciliation')} className="btn-secondary text-sm">
          Back to List
        </button>
      </div>

      {/* Status Overview */}
      <div className="card">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="text-lg font-semibold mb-2">Status</h3>
            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
              result.status === 'MATCHED' ? 'bg-green-100 text-green-800' :
              result.status === 'PARTIALLY_MATCHED' ? 'bg-yellow-100 text-yellow-800' :
              result.status === 'NOT_MATCHED' ? 'bg-red-100 text-red-800' :
              'bg-purple-100 text-purple-800'
            }`}>
              {result.status.replace(/_/g, ' ')}
            </span>
            {result.manuallyResolved && (
              <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                Manually Resolved
              </span>
            )}
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-600">Match Score</p>
            <p className="text-3xl font-bold text-primary-600">{result.matchScore}%</p>
          </div>
        </div>
      </div>

      {/* Record Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Uploaded Record */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 border-b pb-2">Uploaded Record</h3>
          {result.uploadedRecordId ? (
            <div className="space-y-3">
              <div>
                <p className="text-xs text-gray-500">Transaction ID</p>
                <p className="font-medium">{result.uploadedRecordId.transactionId}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Amount</p>
                <p className="font-medium">${result.uploadedRecordId.amount?.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Reference Number</p>
                <p className="font-medium">{result.uploadedRecordId.referenceNumber}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Transaction Date</p>
                <p className="font-medium">
                  {format(new Date(result.uploadedRecordId.transactionDate), 'MMM dd, yyyy')}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-gray-500">No uploaded record</p>
          )}
        </div>

        {/* System Record */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 border-b pb-2">System Record</h3>
          {result.systemRecordId ? (
            <div className="space-y-3">
              <div>
                <p className="text-xs text-gray-500">Transaction ID</p>
                <p className="font-medium">{result.systemRecordId.transactionId}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Amount</p>
                <p className="font-medium">${result.systemRecordId.amount?.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Reference Number</p>
                <p className="font-medium">{result.systemRecordId.referenceNumber}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Transaction Date</p>
                <p className="font-medium">
                  {format(new Date(result.systemRecordId.transactionDate), 'MMM dd, yyyy')}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-gray-500">No matching system record found</p>
          )}
        </div>
      </div>

      {/* Mismatched Fields */}
      {result.mismatchedFields && result.mismatchedFields.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Mismatched Fields</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-red-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                    Field
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                    System Value
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                    Uploaded Value
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                    Variance
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {result.mismatchedFields.map((field, idx) => (
                  <tr key={idx} className="bg-yellow-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {field.field}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {field.systemValue}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {field.uploadedValue}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 font-medium">
                      {field.variance || 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manual Resolution */}
      {canEdit && !result.manuallyResolved && result.status !== 'MATCHED' && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Manual Resolution</h3>
          {!editMode ? (
            <button onClick={() => setEditMode(true)} className="btn-primary">
              Resolve Manually
            </button>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="label">Resolution Notes</label>
                <textarea
                  className="input"
                  rows="4"
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Explain why this reconciliation is being resolved manually..."
                />
              </div>
              <div className="flex space-x-2">
                <button onClick={handleManualResolve} className="btn-primary">
                  Confirm Resolution
                </button>
                <button onClick={() => setEditMode(false)} className="btn-secondary">
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Audit Timeline */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Audit Timeline</h3>
        {auditTimeline.length === 0 ? (
          <p className="text-gray-500">No audit history</p>
        ) : (
          <div className="relative border-l-2 border-gray-200 ml-3 space-y-6">
            {auditTimeline.map((log, idx) => (
              <div key={log._id} className="ml-6 relative">
                <div className="absolute -left-8 w-4 h-4 rounded-full bg-primary-600 border-2 border-white" />
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-medium text-gray-900">{log.action}</p>
                      <p className="text-sm text-gray-600">
                        By {log.performedBy?.name || 'System'}
                      </p>
                    </div>
                    <p className="text-xs text-gray-500">
                      {format(new Date(log.createdAt), 'MMM dd, yyyy HH:mm')}
                    </p>
                  </div>
                  {log.notes && (
                    <p className="text-sm text-gray-700 mt-2">{log.notes}</p>
                  )}
                  {log.changes && log.changes.length > 0 && (
                    <div className="mt-2 text-xs space-y-1">
                      {log.changes.map((change, changeIdx) => (
                        <div key={changeIdx} className="text-gray-600">
                          <span className="font-medium">{change.field}:</span>
                          <span className="line-through ml-1">{JSON.stringify(change.oldValue)}</span>
                          <span className="mx-1">→</span>
                          <span className="text-green-600 font-medium">{JSON.stringify(change.newValue)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReconciliationDetail;
