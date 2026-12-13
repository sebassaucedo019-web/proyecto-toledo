import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import QuienesSomos from './pages/QuienesSomos';
import Terminos from './pages/Terminos';
import Condiciones from './pages/Condiciones';
import UsagePolicy from './pages/UsagePolicy';
import NotFound from './pages/NotFound';
import Register from './pages/Register';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const titles = {
  '/': 'Estacionamiento escolar', '/login': 'Iniciar sesión', '/registro': 'Crear cuenta',
  '/quienes-somos': 'Quiénes somos', '/terminos': 'Términos', '/condiciones': 'Condiciones',
  '/politica-de-uso': 'Política de uso', '/dashboard': 'Mi panel', '/vista-previa': 'Demostración',
};

export default function App() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    document.title = `${titles['/' + pathname.split('/')[1]] || 'Página no encontrada'} | ParkSmart Campus`;
    if (hash === '#como-funciona') document.getElementById('como-funciona')?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <Suspense fallback={<main className="session-screen" role="status">Abriendo ParkSmart…</main>}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
        <Route path="/registro" element={<PublicOnlyRoute><Register /></PublicOnlyRoute>} />
        <Route path="/dashboard/*" element={<ProtectedRoute><Dashboard key="private" /></ProtectedRoute>} />
        <Route path="/vista-previa/*" element={<Dashboard key="preview" preview />} />
        <Route path="/quienes-somos" element={<QuienesSomos />} />
        <Route path="/terminos" element={<Terminos />} />
        <Route path="/condiciones" element={<Condiciones />} />
        <Route path="/politica-de-uso" element={<UsagePolicy />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
