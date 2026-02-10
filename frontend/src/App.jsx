import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { useAuthStore } from './store/authStore';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import Reconciliation from './pages/Reconciliation';
import ReconciliationDetail from './pages/ReconciliationDetail';
import AuditLogs from './pages/AuditLogs';
import Layout from './components/Layout';

// Protected Route Component
const ProtectedRoute = ({ children, roles }) => {
  const { user, token } = useAuthStore();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

function App() {
  return (
    <Router>
      <ToastContainer position="top-right" autoClose={3000} />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route
            path="upload"
            element={
              <ProtectedRoute roles={['admin', 'analyst']}>
                <Upload />
              </ProtectedRoute>
            }
          />
          <Route path="reconciliation" element={<Reconciliation />} />
          <Route path="reconciliation/:id" element={<ReconciliationDetail />} />
          <Route
            path="audit"
            element={
              <ProtectedRoute roles={['admin']}>
                <AuditLogs />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
