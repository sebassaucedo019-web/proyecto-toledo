import { Link } from 'react-router';
import { ArrowRight, ArrowUpRight, Check, Clock3, MapPin, Navigation, Route, ShieldCheck, Sparkles } from 'lucide-react';
import { Header, Footer } from '../components/Layout';
import ParkingMap from '../components/ParkingMap';

export default function LandingPage() {
  return (
    <>
      <Header />
      <main>
        <section className="container landing-hero">
          <div className="hero-copy">
            <span className="eyebrow"><span className="status-dot" /> MOVILIDAD QUE CONECTA</span>
            <h1>Tu día empieza<br />con un <span>buen lugar.</span></h1>
            <p className="hero-description">Menos vueltas. Más tiempo para ti. Descubre una forma más sencilla de llegar y estacionarte en tu campus.</p>
            <div className="hero-actions"><Link to="/login" className="button button-primary">Encuentra tu lugar <ArrowRight size={19} /></Link><Link to="/quienes-somos" className="text-link">Conoce el proyecto <ArrowUpRight size={18} /></Link></div>
            <div className="hero-note"><span className="tiny-icon"><ShieldCheck size={16} /></span> Pensado para nuestra comunidad estudiantil.</div>
          </div>
          <div className="hero-visual">
            <div className="map-preview">
              <div className="preview-header"><div><span className="eyebrow">TU PRÓXIMA PARADA</span><h2>Un lugar para llegar tranquilo.</h2></div><span className="map-icon"><Navigation size={21} /></span></div>
              <ParkingMap />
              <div className="preview-bottom"><span><i className="legend-dot" /> Disponible</span><span><i className="legend-dot occupied-dot" /> Ocupado</span><span className="preview-demo">Vista de demostración</span></div>
            </div>
            <div className="place-ticket"><span className="ticket-icon"><MapPin size={22} /></span><div><span>Tu lugar está aquí</span><strong>Zona B <span>·</span> Lugar 14</strong></div><span className="ticket-check"><Check size={17} /></span></div>
            <div className="visual-caption"><Sparkles size={14} /> Una idea para movernos mejor.</div>
          </div>
        </section>
        <section className="benefit-band" aria-label="Beneficios del proyecto"><div className="container benefit-grid">
          <div><MapPin /><span><strong>Todo en un mismo lugar</strong><small>Tu espacio y la información del campus.</small></span></div>
          <div><Clock3 /><span><strong>Llega con un plan</strong><small>Consulta tu jornada antes de salir.</small></span></div>
          <div><ShieldCheck /><span><strong>Una comunidad que cuida</strong><small>El buen uso del espacio empieza contigo.</small></span></div>
        </div></section>
        <section className="container how-section">
          <div className="section-heading"><div><span className="eyebrow">ASÍ DE SENCILLO</span><h2>Del acceso a tu siguiente clase.</h2></div><p>Explora el recorrido de ParkSmart<br className="desktop-break" /> en tres pequeños pasos.</p></div>
          <div className="steps-grid">
            <article><span className="step-number">01</span><div><h3>Entra a ParkSmart</h3><p>Abre el acceso de demostración y conoce tu panel personal.</p></div><ArrowUpRight size={20} /></article>
            <article><span className="step-number">02</span><div><h3>Ubica tu espacio</h3><p>Revisa la zona, tu lugar y el acceso en el mapa del campus.</p></div><Route size={21} /></article>
            <article><span className="step-number">03</span><div><h3>Continúa con tu día</h3><p>Consulta tu horario y deja listo tu siguiente movimiento.</p></div><Check size={21} /></article>
          </div>
        </section>
        <section className="container landing-cta"><div><span className="eyebrow">HECHO PARA EL CAMPUS</span><h2>Más que estacionarse.<br />Llegar mejor.</h2><p>Conoce la propuesta y forma parte del recorrido.</p></div><Link to="/login" className="button button-white">Explorar ParkSmart <ArrowRight size={19} /></Link></section>
        <p className="demo-disclaimer container">Prototipo académico. Los espacios, horarios y cifras son ilustrativos; no se realizan reservas reales.</p>
      </main>
      <Footer />
    </>
  );
}
