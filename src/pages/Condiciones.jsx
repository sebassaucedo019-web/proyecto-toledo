import { Link } from 'react-router';
import { CircleCheck, ArrowUpRight } from 'lucide-react';
import { Header, Footer } from '../components/Layout';
import './InfoPages.css';

const sections = [
  { title: 'Explora el flujo completo', body: 'Desde el inicio puedes consultar información del proyecto, abrir el formulario y entrar al dashboard. El enlace Cerrar sesión te devuelve al inicio; no existe una sesión autenticada en esta versión.' },
  { title: 'Acciones simuladas', body: 'Las interacciones del panel sirven para mostrar cómo podría utilizarse ParkSmart. No reservan lugares, no registran movimientos reales y no se comunican con sensores, barreras o servicios del campus.' },
  { title: 'Datos para la práctica', body: 'Usa información ficticia en los formularios. Los ejemplos de perfiles, vehículos y horarios están incluidos para presentar la experiencia; no deben tomarse como registros de personas o vehículos reales.' },
  { title: 'Disponibilidad del prototipo', body: 'La demostración funciona mientras el servidor del proyecto está en ejecución. Los cambios de la interfaz pueden restablecerse al recargar la página. No se ofrece monitoreo continuo ni garantía de disponibilidad de estacionamiento.' },
];

export default function Condiciones() {
  return (
    <>
      <Header />
      <main className="info-page container">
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
