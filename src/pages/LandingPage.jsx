import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, ArrowUpRight, Check, Clock3, MapPin, Navigation, Route, ShieldCheck, ExternalLink } from 'lucide-react';
import { Header, Footer } from '../components/Layout';

export default function LandingPage() {
  const [imageUnavailable, setImageUnavailable] = useState(false);
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1}>
        <section className="container landing-hero">
          <div className="hero-copy">
            <span className="eyebrow"><span className="status-dot" /> MOVILIDAD QUE CONECTA</span>
            <h1>Tu día empieza<br />con un <span>buen lugar.</span></h1>
            <p className="hero-description">Acceso para la comunidad del CBTis 122. Consulta la ubicación oficial del plantel y organiza tu llegada.</p>
            <div className="hero-actions"><Link to="/login" className="button button-primary">Iniciar sesión <ArrowRight size={19} /></Link><Link to="/registro" className="text-link">Crear cuenta <ArrowUpRight size={18} /></Link><Link to="/vista-previa" className="text-link preview-link">Ver panel de ejemplo <ArrowUpRight size={17} /></Link></div>
            <div className="hero-note"><span className="tiny-icon"><ShieldCheck size={16} /></span> Pensado para nuestra comunidad estudiantil.</div>
          </div>
          <div className="hero-visual">
            <div className="campus-photo-card">
              {imageUnavailable ? (
                <div className="campus-illustration" aria-hidden="true"><span className="campus-sun" /><div className="campus-building"><strong>CBTIS 122</strong><div className="campus-building-windows">{Array.from({ length: 8 }, (_, index) => <i key={index} />)}</div></div><span className="campus-trees" aria-hidden="true">♧ ♧ ♧</span><span className="campus-lane" /></div>
              ) : (
                <img src="https://cbtis122.edu.mx/portal/assets/img/about.jpg" alt="Fotografía del campus publicada en el portal del CBTis 122" loading="lazy" onError={() => setImageUnavailable(true)} />
              )}
              <div className="campus-photo-overlay"><span className="eyebrow">CBTIS 122 · CHIHUAHUA</span><h2>Tu plantel, más cerca.</h2><p><MapPin size={16}/> Calle 20 #9008, División del Norte</p></div>
            </div>
            <a className="campus-directions" href="https://www.google.com/maps/search/?api=1&query=CBTis+122+Chihuahua" target="_blank" rel="noreferrer"><span><Navigation size={17}/> Abrir ubicación del plantel</span><ExternalLink size={16}/></a>
            <p className="photo-credit">{imageUnavailable ? 'Ilustración conceptual de respaldo; no representa el plano del plantel.' : 'Fotografía del portal oficial del CBTis 122.'} La disponibilidad y distribución de cajones aún no está conectada.</p>
          </div>
        </section>
        <section className="benefit-band" aria-label="Beneficios del proyecto"><div className="container benefit-grid">
          <div><MapPin /><span><strong>Ubicación del plantel</strong><small>Consulta cómo llegar al CBTis 122.</small></span></div>
          <div><Clock3 /><span><strong>Una propuesta clara</strong><small>Explora cómo podría organizarse el acceso.</small></span></div>
          <div><ShieldCheck /><span><strong>Transparencia desde el inicio</strong><small>La disponibilidad real aún no está conectada.</small></span></div>
        </div></section>
        <section className="container how-section">
          <div className="section-heading"><div><span className="eyebrow">ASÍ DE SENCILLO</span><h2>Un recorrido claro, paso a paso.</h2></div><p>Explora la propuesta y conoce<br className="desktop-break" /> las pantallas de ParkSmart.</p></div>
          <div className="steps-grid">
            <article><span className="step-number">01</span><div><h3>Entra a ParkSmart</h3><p>Accede con una cuenta de los dominios institucionales admitidos.</p></div><ArrowUpRight size={20} /></article>
            <article><span className="step-number">02</span><div><h3>Conoce la propuesta</h3><p>Consulta la ubicación del plantel y revisa el mapa conceptual.</p></div><Route size={21} /></article>
            <article><span className="step-number">03</span><div><h3>Administra tu perfil</h3><p>Entra al panel y actualiza tus datos de cuenta.</p></div><Check size={21} /></article>
          </div>
        </section>
        <section className="container landing-cta"><div><span className="eyebrow">HECHO PARA EL CAMPUS</span><h2>Más que estacionarse.<br />Llegar mejor.</h2><p>Conoce la propuesta y forma parte del recorrido.</p></div><Link to="/vista-previa" className="button button-white">Ver panel de ejemplo <ArrowRight size={19} /></Link></section>
        <p className="demo-disclaimer container">Proyecto académico sin operación oficial. El mapa y la disponibilidad real requieren un plano autorizado y datos del plantel.</p>
      </main>
      <Footer />
    </>
  );
}
