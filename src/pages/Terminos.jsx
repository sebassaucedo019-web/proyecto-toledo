import { Link } from 'react-router';
import { FileText, ArrowUpRight } from 'lucide-react';
import { Header, Footer } from '../components/Layout';
import './InfoPages.css';

const sections = [
  { title: 'Un proyecto para aprender', body: 'ParkSmart Campus es un prototipo académico de navegación web. Permite conocer una propuesta de estacionamiento inteligente; no es un sistema oficial del plantel ni administra accesos o reservas reales.' },
  { title: 'Acceso de demostración', body: 'El formulario de inicio de sesión conduce directamente al dashboard. Esta versión no verifica identidades, no crea cuentas y no envía ni guarda contraseñas. Usa datos de ejemplo para recorrerla.' },
  { title: 'Información ilustrativa', body: 'Los lugares, horarios, perfiles y cifras que aparecen en la interfaz son datos de demostración. No representan disponibilidad real ni autorizan el uso de un espacio del campus.' },
  { title: 'Uso responsable', body: 'Utiliza la aplicación para explorar sus pantallas y funcionalidades educativas. Las indicaciones reales de acceso y estacionamiento corresponden siempre al personal y a las normas del plantel.' },
];

export default function Terminos() {
  return (
    <>
      <Header />
      <main className="info-page container">
        <Link to="/" className="info-back">← Volver al inicio</Link>
        <div className="info-document-layout">
          <header className="info-document-header">
            <span className="info-document-icon"><FileText size={26} aria-hidden="true" /></span>
            <span className="eyebrow">INFORMACIÓN DEL PROYECTO</span>
            <h1>Términos de uso</h1>
            <p className="info-lead">Conoce el alcance de esta versión y recorre ParkSmart con claridad.</p>
            <span className="info-document-tag">Versión académica · 2026</span>
            <aside className="info-note"><strong>Una experiencia de demostración</strong><p>Puedes explorar todas las vistas sin una cuenta real.</p></aside>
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
