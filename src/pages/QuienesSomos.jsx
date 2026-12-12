import { Link } from 'react-router';
import { ArrowUpRight, GraduationCap, MapPin, Users, Leaf, Code2, Palette, ClipboardCheck } from 'lucide-react';
import { Header, Footer } from '../components/Layout';
import './InfoPages.css';

const values = [
  { icon: MapPin, title: 'Llegar con más claridad', text: 'Exploramos una forma sencilla de presentar la ubicación del plantel y orientar el recorrido.' },
  { icon: Users, title: 'Diseñado para la comunidad', text: 'La propuesta considera a estudiantes, personal y quienes organizan el acceso al estacionamiento.' },
  { icon: Leaf, title: 'Movilidad con propósito', text: 'Buscamos promover recorridos más ordenados y un uso responsable de los espacios compartidos.' },
];

export default function QuienesSomos() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="info-page container">
        <Link to="/" className="info-back">← Volver al inicio</Link>
        <section className="info-about-hero">
          <div>
            <span className="eyebrow">CONOCE EL PROYECTO</span>
            <h1>Un campus conectado.<br /><span>Un lugar para ti.</span></h1>
            <p className="info-lead">Somos el equipo detrás de ParkSmart Campus, un proyecto académico que explora cómo mejorar la experiencia de estacionamiento en el CBTis 122.</p>
            <Link to="/vista-previa" className="button button-primary">Ver panel de ejemplo <ArrowUpRight size={18} aria-hidden="true" /></Link>
          </div>
          <div className="info-campus-card">
            <div className="info-campus-icon"><GraduationCap size={38} strokeWidth={1.5} aria-hidden="true" /></div>
            <span className="info-mini-label">HECHO PARA NUESTRA COMUNIDAD</span>
            <h2>ParkSmart<br />Campus</h2>
            <p>De una idea en el aula<br />a una experiencia interactiva.</p>
            <span className="info-campus-tag"><span /> Proyecto académico · CBTis 122</span>
          </div>
        </section>
        <section className="info-values-section" aria-labelledby="info-purpose-title">
          <div className="info-section-heading"><span className="eyebrow">NUESTRO PROPÓSITO</span><h2 id="info-purpose-title">La tecnología al servicio del día a día.</h2></div>
          <div className="info-values-grid">
            {values.map(({ icon: Icon, title, text }) => (
              <article className="info-value-card" key={title}>
                <span className="info-value-icon"><Icon size={22} aria-hidden="true" /></span>
                <h3>{title}</h3><p>{text}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="info-team-section" aria-labelledby="info-team-title">
          <div><span className="eyebrow">TRABAJO EN EQUIPO</span><h2 id="info-team-title">Aprender construyendo.</h2><p>Combinamos diseño, programación y pruebas para conectar las pantallas en una aplicación de React. Esta versión demuestra el flujo de navegación con información de ejemplo.</p></div>
          <ul className="info-team-roles">
            <li><Palette size={20} aria-hidden="true" /><div><strong>Diseño de experiencia</strong><span>Interfaces claras, accesibles y adaptables.</span></div></li>
            <li><Code2 size={20} aria-hidden="true" /><div><strong>Desarrollo web</strong><span>Componentes y navegación con React Router.</span></div></li>
            <li><ClipboardCheck size={20} aria-hidden="true" /><div><strong>Pruebas y documentación</strong><span>Recorridos completos y revisión de resultados.</span></div></li>
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
