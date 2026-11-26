import { Link, NavLink } from 'react-router';
import { ArrowUpRight, LogOut, ParkingCircle } from 'lucide-react';

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="ParkSmart Campus, inicio">
      <span className="brand-symbol"><ParkingCircle size={28} strokeWidth={2} /></span>
      <span>ParkSmart<span className="brand-campus">CAMPUS</span></span>
    </Link>
  );
}

export function Header({ dashboard = false }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Brand />
        <nav aria-label="Navegación principal" className="header-nav">
          {dashboard ? (
            <><span className="header-panel-label">Mi dashboard</span><Link to="/" className="button button-secondary button-small"><LogOut size={16} /> Cerrar sesión</Link></>
          ) : (
            <><NavLink to="/quienes-somos" className="nav-about">Quiénes Somos</NavLink><Link to="/login" className="button button-primary button-small">Iniciar Sesión <ArrowUpRight size={17} /></Link></>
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
      <div className="container footer-bottom"><span>© 2026 ParkSmart Campus</span><span>Proyecto académico · CBTis 122</span></div>
    </footer>
  );
}
