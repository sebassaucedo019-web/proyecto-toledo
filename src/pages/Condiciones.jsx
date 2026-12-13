import { Link } from 'react-router';
import { CircleCheck, ArrowUpRight } from 'lucide-react';
import { Header, Footer } from '../components/Layout';
import './InfoPages.css';

const sections = [
  { title: 'Acceso institucional', body: 'Necesitas una dirección con el dominio institucional permitido. Los permisos de estudiante, guardia y administración dependen de tu cuenta.' },
  { title: 'Estado de la reserva', body: 'Tu reserva queda registrada cuando aparece en tu panel. Si no registras la entrada antes de la hora indicada, el sistema libera el cajón.' },
  { title: 'Uso de datos', body: 'El sistema guarda tus datos de cuenta, vehículos, reservas y movimientos de acceso. No compartas tu contraseña ni tu pase QR.' },
  { title: 'Interrupciones', body: 'Si pierdes la conexión, vuelve a consultar tu panel antes de repetir una operación. Acude al personal del estacionamiento si necesitas ayuda al entrar o salir.' },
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
            <span className="eyebrow">CUENTAS Y RESERVAS</span>
            <h1>Condiciones<br />del servicio</h1>
            <p className="info-lead">Cómo se confirma tu reserva y qué hacer si pierdes la conexión.</p>
            <span className="info-document-tag">ParkSmart Campus · CBTis 122</span>
            <aside className="info-note"><strong>Al terminar</strong><p>Si utilizas un equipo compartido, recuerda cerrar tu sesión.</p></aside>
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
