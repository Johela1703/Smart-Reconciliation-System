import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { reconciliationAPI, uploadAPI } from '../services/api';
import { format } from 'date-fns';

const Reconciliation = () => {
  const [results, setResults] = useState([]);
  const [uploadJobs, setUploadJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    uploadJobId: '',
    status: '',
    page: 1,
    limit: 50
  });
  const [pagination, setPagination] = useState({});

  useEffect(() => {
    fetchUploadJobs();
  }, []);

  useEffect(() => {
    fetchReconciliationResults();
  }, [filters]);

  const fetchUploadJobs = async () => {
    try {
      const response = await uploadAPI.getAllUploadJobs({ status: 'COMPLETED' });
      setUploadJobs(response.data.uploadJobs);
    } catch (error) {
      console.error('Failed to fetch upload jobs', error);
    }
  };

  const fetchReconciliationResults = async () => {
    try {
      setLoading(true);
      const response = await reconciliationAPI.getResults(filters);
      setResults(response.data.results);
      setPagination({
        page: response.data.page,
        pages: response.data.pages,
        total: response.data.total
      });
    } catch (error) {
      toast.error('Failed to load reconciliation results');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      'MATCHED': 'bg-green-100 text-green-800',
      'PARTIALLY_MATCHED': 'bg-yellow-100 text-yellow-800',
      'NOT_MATCHED': 'bg-red-100 text-red-800',
      'DUPLICATE': 'bg-purple-100 text-purple-800'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Reconciliation Results</h1>
      </div>

      {/* Filters */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Upload Job</label>
            <select
              className="input"
              value={filters.uploadJobId}
              onChange={(e) => setFilters({ ...filters, uploadJobId: e.target.value, page: 1 })}
            >
              <option value="">All Upload Jobs</option>
              {uploadJobs.map((job) => (
                <option key={job._id} value={job._id}>
                  {job.fileName} - {format(new Date(job.createdAt), 'MMM dd, yyyy')}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select
              className="input"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            >
              <option value="">All Status</option>
              <option value="MATCHED">Matched</option>
              <option value="PARTIALLY_MATCHED">Partially Matched</option>
              <option value="NOT_MATCHED">Not Matched</option>
              <option value="DUPLICATE">Duplicate</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">
            Results ({pagination.total?.toLocaleString() || 0})
          </h3>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="text-lg text-gray-600">Loading results...</div>
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-lg text-gray-600">No results found</div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Transaction ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Reference
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Match Score
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {results.map((result) => (
                    <tr key={result._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {result.uploadedRecordId?.transactionId || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        ${result.uploadedRecordId?.amount?.toFixed(2) || '0.00'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {result.uploadedRecordId?.referenceNumber || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadge(result.status)}`}>
                          {result.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {result.matchScore}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <Link
                          to={`/reconciliation/${result._id}`}
                          className="text-primary-600 hover:text-primary-900"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between mt-4 px-6 py-3 bg-gray-50 border-t">
              <div className="text-sm text-gray-700">
                Page {pagination.page} of {pagination.pages}
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                  disabled={filters.page === 1}
                  className="btn-secondary text-sm disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                  disabled={filters.page >= pagination.pages}
                  className="btn-secondary text-sm disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Reconciliation;
