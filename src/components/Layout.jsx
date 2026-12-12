import { Link, NavLink } from 'react-router';
import { ArrowUpRight, LogOut, ParkingCircle } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useNavigate } from 'react-router';

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="ParkSmart Campus, inicio">
      <span className="brand-symbol"><ParkingCircle size={28} strokeWidth={2} /></span>
      <span>ParkSmart<span className="brand-campus">CAMPUS</span></span>
    </Link>
  );
}

export function Header({ dashboard = false, preview = false }) {
  const logout = useAuthStore(state => state.logout);
  const navigate = useNavigate();
  function signOut() { logout(); navigate('/', { replace: true }); }
  return (
    <header className="site-header">
      <a href="#main-content" className="skip-link">Saltar al contenido</a>
      <div className="container header-inner">
        <Brand />
        <nav aria-label="Navegación principal" className="header-nav">
          {dashboard && preview ? (
            <><span className="header-panel-label">Vista previa</span><Link to="/" className="button button-secondary button-small">Volver al inicio</Link></>
          ) : dashboard ? (
            <><span className="header-panel-label">Mi estacionamiento</span><button type="button" onClick={signOut} className="button button-secondary button-small"><LogOut size={16} /> Cerrar sesión</button></>
          ) : (
            <><NavLink to="/quienes-somos" className={({ isActive }) => `nav-about${isActive ? ' active' : ''}`}>Quiénes somos</NavLink><Link to="/login" className="button button-primary button-small">Iniciar sesión <ArrowUpRight size={17} /></Link></>
          )}
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div><Brand /><p>Un mejor inicio para tu día en el campus.</p></div>
        <nav aria-label="Enlaces legales"><Link to="/terminos">Términos</Link><Link to="/condiciones">Condiciones</Link></nav>
      </div>
      <div className="container footer-bottom"><span>© {new Date().getFullYear()} ParkSmart Campus</span><span>Proyecto académico · CBTis 122</span></div>
    </footer>
  );
}
