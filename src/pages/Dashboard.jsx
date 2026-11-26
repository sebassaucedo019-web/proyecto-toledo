import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, ArrowUpRight, Award, BookOpen, CarFront, Check, CheckCircle2, ChevronDown, Clock3, Code2, Database, Map, MapPin, ParkingCircle, ShieldCheck, Sparkles, Timer, TrendingUp } from 'lucide-react';
import { Header } from '../components/Layout';
import './Dashboard.css';

const classes = [
  { time: '07:00', title: 'Matemáticas Avanzadas', room: 'Edificio C · Salón 201', Icon: BookOpen },
  { time: '09:00', title: 'Programación Web', room: 'Edificio C · Laboratorio 3', Icon: Code2 },
  { time: '11:00', title: 'Bases de Datos', room: 'Edificio B · Salón 104', Icon: Database },
];

export default function Dashboard() {
  const [slotState, setSlotState] = useState('assigned');
  const [showMap, setShowMap] = useState(false);
  const [message, setMessage] = useState('Tu lugar de ejemplo está listo para tu llegada.');
  const assigned = slotState !== 'released';
  const occupied = slotState === 'occupied';
  const totalOccupied = occupied ? 143 : 142;
  const percentage = Math.round((totalOccupied / 180) * 100);

  function updateSlot() {
    if (slotState === 'assigned') {
      setSlotState('occupied');
      setMessage('Llegada confirmada en esta demostración. Ahora puedes liberar el lugar.');
    } else if (slotState === 'occupied') {
      setSlotState('released');
      setMessage('Lugar liberado en esta demostración. Puedes volver a asignarlo.');
    } else {
      setSlotState('assigned');
      setMessage('Lugar B-14 asignado de nuevo en esta demostración.');
    }
  }

  return (
    <>
      <Header dashboard />
      <main className="container dash-main" id="contenido">
        <div className="dash-heading">
          <div>
            <p className="eyebrow">TU CAMPUS, MÁS CERCA</p>
            <h1>Todo listo para llegar.</h1>
            <p>Tu espacio, tu horario y el campus en un solo lugar.</p>
          </div>
          <span className="dash-demo"><Sparkles size={15} /> Datos de demostración</span>
        </div>

        <div className="dash-grid">
          <div className="dash-column">
            <section className="dash-slot" aria-labelledby="slot-title">
              <div className="dash-section-top">
                <span className="dash-label"><ShieldCheck size={17} /> TU LUGAR ASIGNADO</span>
                <span className="dash-tag">{occupied ? 'Llegada confirmada' : assigned ? 'Listo para ti' : 'Sin asignación'}</span>
              </div>
              <div className="dash-place">
                <div>
                  <h2 id="slot-title">{assigned ? 'Zona B · Lugar 14' : 'Un lugar para tu próxima visita'}</h2>
                  <p><MapPin size={16} /> Edificio C · Laboratorios de cómputo</p>
                </div>
                <div className="dash-parking-symbol" aria-hidden="true">P</div>
              </div>
              <div className="dash-mini-parking" aria-hidden="true">
                {[12, 13, 14, 15, 16].map((number) => (
                  <div key={number} className={`dash-mini-slot ${number === 14 && assigned ? 'dash-mini-selected' : ''}`}>
                    {number === 14 && assigned ? <CarFront size={29} /> : <span>{number}</span>}
                    {number === 14 && assigned && <small>TU LUGAR</small>}
                  </div>
                ))}
              </div>
              <div className="dash-access">
                <span className="dash-icon-box"><MapPin size={21} /></span>
                <div><small>ACCESO VEHICULAR</small><strong>Puerta 2 Norte</strong><span>Av. de las Industrias</span></div>
                <span className="dash-walk"><Timer size={17} /> 3 min al aula</span>
              </div>
              <div className="dash-actions">
                <button className="button button-secondary" type="button" onClick={() => setShowMap(!showMap)} aria-expanded={showMap} aria-controls="campus-map"><Map size={17} /> {showMap ? 'Ocultar mapa' : 'Ver mapa'}<ChevronDown size={15} className={showMap ? 'dash-chevron-up' : ''} /></button>
                <button className="button button-primary" type="button" onClick={updateSlot}>{occupied ? <ArrowUpRight size={17} /> : <CheckCircle2 size={17} />}{occupied ? 'Liberar lugar' : assigned ? 'Confirmar llegada' : 'Asignar lugar demo'}</button>
              </div>
              <p className="dash-live-message" role="status">{message}</p>
            </section>

            {showMap && (
              <section className="dash-card dash-map-card" id="campus-map" aria-labelledby="map-title">
                <div className="dash-section-top"><h2 id="map-title">Tu ruta en el campus</h2><span className="dash-tag">Esquema ilustrativo</span></div>
                <div className="dash-map">
                  <div className="dash-map-building">EDIFICIO C <span>Laboratorios de cómputo</span></div>
                  <div className="dash-map-walk">·············· <span>3 min a pie</span> ··············</div>
                  <div className="dash-map-zones"><div>Zona A</div><div className="dash-map-active"><ParkingCircle size={23} /><strong>Zona B</strong><span>{assigned ? 'Tu lugar: B-14' : 'Lugar B-14 libre'}</span></div><div>Zona C</div></div>
                  <div className="dash-map-road"><ArrowUpRight size={20} /> Entrada · Puerta 2 Norte</div>
                </div>
                <p className="dash-note">Referencia visual de la propuesta; no representa un plano verificado del plantel.</p>
              </section>
            )}

            <section className="dash-classes" aria-labelledby="classes-title">
              <div className="dash-section-top"><div><h2 id="classes-title">Próximas clases</h2><p>Tu horario de ejemplo</p></div><span className="dash-tag">Lunes</span></div>
              <div className="dash-class-list">
                {classes.map(({ time, title, room, Icon }, index) => (
                  <article className="dash-class" key={time}>
                    <span className={`dash-class-icon ${index === 0 ? 'dash-class-first' : ''}`}><Icon size={21} /></span>
                    <div><h3>{title}</h3><p>{room}</p></div>
                    <time>{time}<small>hrs</small></time>
                  </article>
                ))}
              </div>
            </section>
          </div>

          <div className="dash-column">
            <section className="dash-card dash-reputation" aria-labelledby="reputation-title">
              <div className="dash-section-top"><h2 id="reputation-title"><Award size={20} /> Reputación cívica</h2><span className="dash-purple-tag">Excelente</span></div>
              <div className="dash-points"><div><strong>95</strong><span>/ 100 pts</span></div><span><TrendingUp size={16} /> +3 este mes</span></div>
              <div className="dash-progress" role="meter" aria-label="Reputación de demostración" aria-valuenow={95} aria-valuemin={0} aria-valuemax={100}><span /></div>
              <p>Cuidar tu espacio también es cuidar tu campus. Este es un ejemplo de tu historial de convivencia.</p>
              <div className="dash-good-habits"><span><Clock3 size={18} /><strong>0 retardos<small>Salida a tiempo</small></strong></span><span><ShieldCheck size={18} /><strong>24 visitas<small>Sin incidencias</small></strong></span></div>
            </section>

            <section className="dash-card" aria-labelledby="capacity-title">
              <div className="dash-section-top"><h2 id="capacity-title">Capacidad del campus</h2><span className="dash-small-label">SIMULACIÓN</span></div>
              <div className="dash-capacity"><div><strong>{totalOccupied}<span> / 180</span></strong><p>Cajones ocupados</p></div><div className="dash-donut" style={{ '--occupancy': `${percentage}%` }} aria-label={`${percentage}% de ocupación simulada`}><span>{percentage}%</span></div></div>
              <div className="dash-capacity-line"><span><ParkingCircle size={17} /> Lugares disponibles</span><strong>{180 - totalOccupied}</strong></div>
              <div className="dash-capacity-line"><span><MapPin size={17} /> Disponibles en Zona B</span><strong>{occupied ? 3 : 4}</strong></div>
              <p className="dash-note">Las cifras cambian al confirmar o liberar tu lugar de prueba. No hay conexión con sensores.</p>
            </section>

            <aside className="dash-tip"><span><Check size={22} /></span><div><strong>Un pequeño gesto, un mejor campus.</strong><p>Al salir, libera tu lugar para que alguien más pueda usarlo.</p></div></aside>
          </div>
        </div>
        <footer className="dash-footer"><span>ParkSmart Campus · Prototipo académico</span><Link to="/"><ArrowLeft size={15} /> Volver al inicio</Link></footer>
      </main>
    </>
  );
}
