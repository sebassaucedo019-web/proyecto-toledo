import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuthStore } from '../store/useAuthStore';

export function ProtectedRoute({ children }) {
  const { token, user, fetchMe, logout } = useAuthStore();
  const location = useLocation();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [checked, setChecked] = useState(null);
  useEffect(() => {
    if (!token) return;
    let active = true;
    setError('');
    fetchMe().then(() => { if (active) setChecked(token); })
      .catch(cause => { if (active) setError(cause.message); });
    return () => { active = false; };
  }, [token, attempt, fetchMe]);

  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user && checked === token) return children;
  return <main className="session-screen" role="status">
    {error ? <>
      <p>{error}</p>
      <button className="button button-primary" onClick={() => setAttempt(value => value + 1)}>Reintentar</button>
      <button className="text-link" onClick={logout}>Cerrar sesión</button>
    </> : 'Consultando tu cuenta…'}
  </main>;
}

export function PublicOnlyRoute({ children }) {
  const token = useAuthStore(state => state.token);
  const { state } = useLocation();
  const path = state?.from?.startsWith('/dashboard/') ? state.from : '/dashboard';
  return token ? <Navigate to={path} replace /> : children;
}
