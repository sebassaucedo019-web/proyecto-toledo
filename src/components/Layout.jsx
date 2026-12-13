import { useState } from 'react';
import { Link, NavLink } from 'react-router';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';

export const directions = 'https://www.google.com/maps/search/?api=1&query=CBTis+122+Chihuahua';

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="ParkSmart Campus, inicio">
      <img src="/favicon.svg" alt="" width="40" height="40" />
      <span>Park<span>Smart</span><small>CAMPUS</small></span>
    </Link>
  );
}

export function Header() {
  const signedIn = useAuthStore(state => !!state.token);
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header" onKeyDown={event => {
      if (event.key === 'Escape') setOpen(false);
    }}>
      <a href="#main-content" className="skip-link">Saltar al contenido</a>
      <div className="container header-inner">
        <Brand />
        <nav id="public-menu" aria-label="Navegación principal" className={open ? 'expanded' : ''} onClick={() => setOpen(false)}>
          <NavLink to="/" end>Inicio</NavLink>
          <Link to="/#como-funciona">Cómo funciona</Link>
          <NavLink to="/quienes-somos">Quiénes somos</NavLink>
          <Link className="mobile-only" to="/vista-previa">Explorar demo</Link>
          {!signedIn && <Link className="mobile-only" to="/registro">Crear cuenta</Link>}
        </nav>
        <div className="header-actions">
          {signedIn ? <Link className="button button-primary" to="/dashboard">Mi panel <ArrowUpRight size={17} /></Link> : <>
            <Link to="/login" className="login-link">Iniciar sesión</Link>
            <Link to="/registro" className="button button-primary">Crear cuenta <ArrowUpRight size={17} /></Link>
          </>}
          <button className="icon-button mobile-only" aria-controls="public-menu" aria-expanded={open} onClick={() => setOpen(!open)} aria-label={open ? 'Cerrar menú' : 'Abrir menú'}>{open ? <X /> : <Menu />}</button>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <Brand />
        <span>Proyecto académico · CBTis 122</span>
        <nav aria-label="Enlaces legales">
          <Link to="/terminos">Términos</Link>
          <Link to="/condiciones">Condiciones</Link>
          <Link to="/politica-de-uso">Política de uso</Link>
        </nav>
      </div>
    </footer>
  );
}
