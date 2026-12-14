import { Link } from 'react-router';
import { FileText, ArrowUpRight } from 'lucide-react';
import { Header, Footer } from '../components/Layout';
import './InfoPages.css';

const sections = [
  { title: 'Tu cuenta', body: 'Usa tu cuenta institucional del CBTis 122. Si entras con Google, ParkSmart verifica tu identidad y vincula tu correo con tu perfil. Nunca compartas tu sesión.' },
  { title: 'Reservas', body: 'Elige un vehículo registrado y un cajón disponible. Solo puedes tener una reserva vigente. Cancélala si no vas a utilizar el espacio.' },
  { title: 'Mapa y disponibilidad', body: 'El mapa agrupa los cajones publicados por zona y número. Los estados provienen de los registros del sistema y pueden diferir de la ocupación física. Consulta la señalización del plantel.' },
  { title: 'Entrada y salida', body: 'Tu QR es personal. Muéstralo al personal del plantel una vez al entrar y otra al salir. El pase deja de funcionar cuando se registra tu salida. Las normas del plantel y las indicaciones del personal tienen prioridad.' },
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
            <p className="info-lead">Consulta las reglas para reservar un cajón y utilizar tu pase.</p>
            <span className="info-document-tag">ParkSmart Campus · CBTis 122</span>
            <aside className="info-note"><strong>Uso del pase QR</strong><p>Muestra tu pase vigente al personal de acceso. Al renovarlo se invalida el anterior.</p></aside>
          </header>
          <div className="info-document-content">
            {sections.map((section, index) => <section className="info-document-section" key={section.title}><span className="info-section-number">0{index + 1}</span><div><h2>{section.title}</h2><p>{section.body}</p></div></section>)}
            <div className="info-related"><div><strong>¿Cómo funciona esta versión?</strong><span>Consulta las condiciones del servicio.</span></div><Link to="/condiciones" className="info-related-link">Ver condiciones <ArrowUpRight size={18} aria-hidden="true" /></Link></div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
