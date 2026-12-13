import { Link } from 'react-router';
import { ArrowRight, ArrowUpRight, ChevronRight, MapPin, MapPinned, QrCode, Navigation, UserRound, ShieldCheck } from 'lucide-react';
import { Header, Footer, directions } from '../components/Layout';
import { useAuthStore } from '../store/useAuthStore';

const steps = [
  [UserRound, 'Entra con tu correo', 'Usa tu cuenta institucional y agrega los datos de tu vehículo.'],
  [MapPinned, 'Elige un cajón', 'Explora las zonas del mapa y reserva un espacio disponible.'],
  [QrCode, 'Muestra tu pase', 'Abre tu código QR para que el personal valide tu llegada.'],
];

export default function LandingPage() {
  const signedIn = useAuthStore(state => !!state.token);
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1}>
        <section className="hero">
          <div className="container hero-layout">
            <div className="hero-copy">
              <a className="campus-label" href={directions} target="_blank" rel="noreferrer">
                <MapPin size={16} /> CBTis 122 <span /> Chihuahua, Chih.
              </a>
              <h1>Estaciónate<br /><em>sin vueltas.</em></h1>
              <p>Encuentra tu lugar en el campus, reserva desde tu celular y lleva tu pase QR siempre a la mano.</p>
              <div className="hero-buttons">
                <Link className="button button-primary" to={signedIn ? '/dashboard' : '/login'}>{signedIn ? 'Ir a mi panel' : 'Iniciar sesión'} <ArrowRight size={19} /></Link>
                <Link className="button button-secondary" to="/vista-previa"><MapPinned size={19} /> Explorar demo</Link>
              </div>
              <small><ShieldCheck size={16} /> Acceso con correo institucional</small>
            </div>
            <div className="hero-art">
              <svg className="route-trace" viewBox="0 0 700 530" aria-hidden="true">
                <path d="M48 326C-12 274 22 203 98 193S169 60 282 62 419 150 557 56Q649 -6 726 62M356 469Q412 506 521 453T740 419" fill="none" stroke="#83c6a8" strokeWidth="2" strokeDasharray="6 8" />
                <circle cx="47" cy="326" r="8" fill="#fff" stroke="#60b894" strokeWidth="5" />
              </svg>
              <img src="/campus.png" alt="Ilustración de un estacionamiento escolar con un cajón libre marcado en verde" width="1536" height="1024" fetchPriority="high" />
              <Link className="hero-ticket" to="/vista-previa" aria-label="Ver ejemplo de reserva en el mapa">
                <span className="ticket-icon"><QrCode size={27} /></span>
                <span><small>Reserva de ejemplo</small><strong>Zona A · Cajón 04</strong></span>
                <ChevronRight size={18} />
              </Link>
            </div>
          </div>
        </section>
        <section id="como-funciona" className="how container">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2>¿Cómo funciona?</h2>
            <Link to="/vista-previa" className="text-link">Probar sin cuenta <ArrowUpRight size={17} /></Link>
          </div>
          <ol className="steps">
            {steps.map(([Icon, title, description], index) =>
              <li key={title}>
                <div className="step-top"><span><Icon size={25} /></span><small>0{index + 1}</small></div>
                <h3>{title}</h3><p>{description}</p>
              </li>
            )}
          </ol>
        </section>
        <section className="container campus-strip">
          <div><span className="eyebrow">CBTis 122 · Chihuahua</span><h2>¿Cómo llegar al plantel?</h2><p>Calle 20 #9008, División del Norte</p></div>
          <a href={directions} target="_blank" rel="noreferrer" className="button button-white"><Navigation size={18} /> Abrir en Maps</a>
        </section>
        <p className="container academic">Proyecto académico. La demo usa datos de ejemplo y sus pases no autorizan el acceso al plantel.</p>
      </main>
      <Footer />
    </>
  );
}
