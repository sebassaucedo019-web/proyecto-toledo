import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import QuienesSomos from './pages/QuienesSomos';
import Terminos from './pages/Terminos';
import Condiciones from './pages/Condiciones';
import NotFound from './pages/NotFound';

const titles = {
  '/': 'Tu campus, un lugar para ti',
  '/login': 'Iniciar sesión',
  '/dashboard': 'Mi dashboard',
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
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/quienes-somos" element={<QuienesSomos />} />
      <Route path="/terminos" element={<Terminos />} />
      <Route path="/condiciones" element={<Condiciones />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
