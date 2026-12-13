import { Link } from 'react-router';
import { ShieldCheck } from 'lucide-react';
import { Header, Footer } from '../components/Layout';
import './InfoPages.css';

const policies = [
  ['Cuenta personal', 'Usa tu correo institucional. Mantén tu contraseña en privado y cierra sesión al terminar en una computadora compartida.'],
  ['Uso del estacionamiento', 'Registra únicamente vehículos que puedas utilizar. Si tus planes cambian, cancela tu reserva para liberar el cajón. Respeta la señalización y los espacios accesibles.'],
  ['Pases de acceso', 'Muestra tu QR solo al personal autorizado. Si vence, solicita uno nuevo desde tu reserva. Las indicaciones del plantel tienen prioridad.'],
  ['Uso de datos', 'Tu perfil y tus reservaciones se consultan con tu sesión. El lector procesa las imágenes en el dispositivo y envía solo el código para validarlo. En la demo usa datos ficticios.'],
];

export default function UsagePolicy() {
  return <>
    <Header />
    <main id="main-content" className="container info-page" tabIndex={-1}>
      <Link to="/" className="info-back">← Volver al inicio</Link>
      <div className="info-document-layout">
        <header className="info-document-header">
          <span className="info-document-icon"><ShieldCheck /></span>
          <span className="eyebrow">ParkSmart Campus</span>
          <h1>Política de uso</h1>
          <p className="info-lead">Cuida tu cuenta y comparte el estacionamiento con el resto de la comunidad.</p>
          <Link to="/terminos" className="text-link">Ver términos de uso →</Link>
        </header>
        <div className="info-document-content">
          {policies.map(([title, text], index) => <section className="info-document-section" key={title}>
            <span className="info-section-number">0{index + 1}</span><div><h2>{title}</h2><p>{text}</p></div>
          </section>)}
        </div>
      </div>
    </main>
    <Footer />
  </>;
}
