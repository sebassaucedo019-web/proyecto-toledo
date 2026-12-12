import { Navigate, useLocation } from 'react-router';
import { useAuthStore } from '../store/useAuthStore';

export function ProtectedRoute({ children }) {
  const token = useAuthStore(state => state.token);
  const location = useLocation();
  return token ? children : <Navigate to="/login" replace state={{ from: location }} />;
}

export function PublicOnlyRoute({ children }) {
  const token = useAuthStore(state => state.token);
  return token ? <Navigate to="/dashboard" replace /> : children;
}
