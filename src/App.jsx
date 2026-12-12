import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import QuienesSomos from './pages/QuienesSomos';
import Terminos from './pages/Terminos';
import Condiciones from './pages/Condiciones';
import NotFound from './pages/NotFound';
import Register from './pages/Register';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';

const titles = {
  '/': 'Tu campus, un lugar para ti',
  '/login': 'Iniciar sesión',
  '/registro': 'Crear cuenta',
  '/dashboard': 'Mi estacionamiento',
  '/vista-previa': 'Vista previa del estacionamiento',
  '/quienes-somos': 'Quiénes somos',
  '/terminos': 'Términos de uso',
  '/condiciones': 'Condiciones del servicio',
};

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = `${titles[pathname] || 'Página no encontrada'} | ParkSmart Campus`;
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
      <Route path="/registro" element={<PublicOnlyRoute><Register /></PublicOnlyRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/vista-previa" element={<Dashboard preview />} />
      <Route path="/quienes-somos" element={<QuienesSomos />} />
      <Route path="/terminos" element={<Terminos />} />
      <Route path="/condiciones" element={<Condiciones />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
