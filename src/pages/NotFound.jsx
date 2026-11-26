import { Link } from 'react-router';
import { MapPin, ArrowUpRight } from 'lucide-react';
import { Header, Footer } from '../components/Layout';
import './InfoPages.css';

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="info-page info-not-found container">
        <div className="info-error-art" aria-hidden="true"><span className="info-error-lane" /><span className="info-error-number">404</span><span className="info-error-pin"><MapPin size={32} strokeWidth={1.7} /></span></div>
        <span className="eyebrow">FUERA DE RUTA</span>
        <h1>Este lugar no está en el mapa.</h1>
        <p className="info-lead">La página que buscas no existe o cambió de dirección.<br />Volvamos a un lugar conocido.</p>
        <div className="info-error-actions"><Link to="/" className="button button-primary">← Volver al inicio</Link><Link to="/login" className="button button-secondary">Iniciar sesión <ArrowUpRight size={17} aria-hidden="true" /></Link></div>
      </main>
      <Footer />
    </>
  );
}
