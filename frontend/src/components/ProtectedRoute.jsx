import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { isAdminLoggedIn, user, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (requireAdmin) {
    if (!isAdminLoggedIn) {
      return <Navigate to="/admin/login" replace />;
    }
  } else {
    if (!user) {
      return <Navigate to="/login" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
