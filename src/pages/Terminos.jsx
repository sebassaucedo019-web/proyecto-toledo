import { Link } from 'react-router';
import { FileText, ArrowUpRight } from 'lucide-react';
import { Header, Footer } from '../components/Layout';
import './InfoPages.css';

const sections = [
  { title: 'Un proyecto para aprender', body: 'ParkSmart Campus es un prototipo académico que presenta una propuesta de gestión de estacionamiento. No es un sistema oficial del plantel y la interfaz no controla accesos, barreras ni sensores.' },
  { title: 'Acceso institucional', body: 'Los formularios aceptan los dominios institucionales configurados para el proyecto. La confirmación de que cada persona controla ese correo requiere habilitar un servicio de verificación por email.' },
  { title: 'Información ilustrativa', body: 'El diagrama de cajones y los estados visuales son una muestra de diseño. No representan el plano oficial, disponibilidad real ni una asignación de espacio.' },
  { title: 'Uso responsable', body: 'Utiliza la aplicación para explorar la propuesta y sus pantallas educativas. Las indicaciones reales de acceso y estacionamiento corresponden siempre al personal y a las normas del plantel.' },
];

export default function Terminos() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="info-page container">
        <Link to="/" className="info-back">← Volver al inicio</Link>
        <div className="info-document-layout">
          <header className="info-document-header">
            <span className="info-document-icon"><FileText size={26} aria-hidden="true" /></span>
            <span className="eyebrow">INFORMACIÓN DEL PROYECTO</span>
            <h1>Términos de uso</h1>
            <p className="info-lead">Conoce el alcance de esta versión y recorre ParkSmart con claridad.</p>
            <span className="info-document-tag">Versión académica · 2026</span>
            <aside className="info-note"><strong>Una experiencia de demostración</strong><p>Explora el diseño. No uses el mapa como guía de estacionamiento.</p></aside>
          </header>
          <div className="info-document-content">
            {sections.map((section, index) => <section className="info-document-section" key={section.title}><span className="info-section-number">0{index + 1}</span><div><h2>{section.title}</h2><p>{section.body}</p></div></section>)}
            <div className="info-related"><div><strong>¿Cómo funciona esta versión?</strong><span>Consulta las condiciones de la demostración.</span></div><Link to="/condiciones" className="info-related-link">Ver condiciones <ArrowUpRight size={18} aria-hidden="true" /></Link></div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
