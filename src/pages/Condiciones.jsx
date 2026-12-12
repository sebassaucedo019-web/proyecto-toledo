import { Link } from 'react-router';
import { CircleCheck, ArrowUpRight } from 'lucide-react';
import { Header, Footer } from '../components/Layout';
import './InfoPages.css';

const sections = [
  { title: 'Explora el flujo completo', body: 'Desde el inicio puedes conocer el proyecto, crear una cuenta institucional o iniciar sesión y abrir tu panel personal. Cerrar sesión termina la sesión activa y te lleva de regreso al inicio.' },
  { title: 'Mapa conceptual', body: 'El diagrama de cajones sirve para presentar la propuesta visual. No es el plano del plantel y sus colores no reportan ocupación ni disponibilidad real.' },
  { title: 'Datos para la práctica', body: 'Usa datos propios solo en el entorno local y no incluyas contraseñas, tokens o información sensible en capturas. Los datos de ejemplo no corresponden a vehículos ni personas reales.' },
  { title: 'Disponibilidad del prototipo', body: 'Las funciones de cuenta dependen de que el frontend, el servidor GraphQL y MongoDB estén disponibles. El prototipo no ofrece monitoreo continuo ni autoriza el uso de un cajón.' },
];

export default function Condiciones() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="info-page container">
        <Link to="/" className="info-back">← Volver al inicio</Link>
        <div className="info-document-layout">
          <header className="info-document-header">
            <span className="info-document-icon"><CircleCheck size={26} aria-hidden="true" /></span>
            <span className="eyebrow">ANTES DE EXPLORAR</span>
            <h1>Condiciones<br />del servicio</h1>
            <p className="info-lead">Qué puedes hacer en el prototipo y qué esperar de la demostración.</p>
            <span className="info-document-tag">Versión académica · 2026</span>
            <aside className="info-note"><strong>Tu recorrido, sin complicaciones</strong><p>El botón de regreso al inicio siempre está a tu alcance.</p></aside>
          </header>
          <div className="info-document-content">
            {sections.map((section, index) => <section className="info-document-section" key={section.title}><span className="info-section-number">0{index + 1}</span><div><h2>{section.title}</h2><p>{section.body}</p></div></section>)}
            <div className="info-related"><div><strong>Conoce el alcance del proyecto</strong><span>Lee los términos de uso de ParkSmart.</span></div><Link to="/terminos" className="info-related-link">Ver términos <ArrowUpRight size={18} aria-hidden="true" /></Link></div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
