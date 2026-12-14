import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowRight, BadgeCheck, Building2, CarFront, Clock3, MapPin, MapPinned, Maximize2, Navigation, QrCode, ScanLine, Ticket } from 'lucide-react';
import { directions } from '../components/Layout';
import ParkingMap from '../components/ParkingMap';
import CampusOverview from '../components/CampusOverview';
import { useParking, useResource, useAction, useZone } from '../store/ParkingContext';
import { Alert, Confirm, Loading, Modal, formatTime, spotName } from '../components/PanelControls';
import { nextClass } from '../utils/schedule';
import { noRoom, suggestedSpace } from '../utils/groupSchedule';

function ExitPass({ booking, onRefresh }) {
  const [expanded, setExpanded] = useState(false);
  const qr = booking.exitQr;
  return <div className="qr-area">
    <strong role="status"><BadgeCheck size={19} /> Entrada registrada</strong>
    {qr ? <>
      <QRCodeSVG title="Pase personal de salida" value={qr} size={236} level="M" marginSize={4} />
      <button className="button button-secondary button-small" onClick={() => setExpanded(true)}>
        <Maximize2 size={17} /> Ampliar QR de salida
      </button>
      <p>Muéstralo al personal al salir. Cuando lo escaneen y confirmen tu salida, tu cajón quedará libre.</p>
      {expanded && <Modal title="QR de salida" onClose={() => setExpanded(false)}>
        <div className="exit-qr-large">
          <QRCodeSVG title="QR de salida ampliado" value={qr} size={380} level="M" marginSize={4} />
          <strong>{spotName(booking.spot)}</strong>
        </div>
      </Modal>}
    </> : <>
      <p>No pudimos mostrar el QR. Vuelve a intentarlo o muestra tu folio al personal de salida.</p>
      <button className="text-link" onClick={onRefresh}>Volver a cargar el QR</button>
    </>}
    <div className="exit-folio"><small>Folio de respaldo</small><code>{booking.id}</code></div>
  </div>;
}

function DigitalPass({ booking, onRefresh }) {
  const action = useAction();
  const { pass } = useParking();
  const [now, setNow] = useState(Date.now);
  const inside = booking.status === 'CHECKED_IN';
  const ticket = pass?.reservationId === booking.id ? pass : null;
  const deadline = Date.parse(booking.expiresAt);
  const expired = deadline <= now;
  const remaining = ticket ? Math.ceil((Math.min(deadline, Date.parse(ticket.expiresAt)) - now) / 1000) : 0;
  useEffect(() => {
    if (inside || expired) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [inside, expired]);
  useEffect(() => {
    if (!inside && expired) onRefresh();
  }, [inside, expired, onRefresh]);

  if (inside) return <ExitPass booking={booking} onRefresh={onRefresh} />;
  if (expired) return <div className="pass-message"><Clock3 /><strong>Tu reservación venció</strong><p>Si sigue activa, cancélala para liberar el cajón.</p><button className="text-link" onClick={onRefresh}>Actualizar</button></div>;
  return <>
    {remaining > 0 ? <div className="qr-area">
      <QRCodeSVG title="Pase personal de acceso" value={ticket.token} size={236} level="M" marginSize={4} />
      <strong><Clock3 size={16} /> Tiempo para entrar · {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</strong>
      <p>Muestra este QR al entrar y al salir. El pase se actualiza automáticamente.</p>
    </div> : <>
      <p>{ticket ? 'Tu pase venció. Genera otro mientras tu reserva esté activa.' : 'Genera tu pase cuando estés cerca de la entrada.'}</p>
      <button className="button button-primary w-full" disabled={action.busy} onClick={() => action.run('generateAccessQr', { reservationId: booking.id })}><QrCode size={18} />{action.busy ? 'Generando…' : 'Generar pase QR'}</button>
    </>}
    <Alert message={action.error} />
  </>;
}

function Reservation({ booking }) {
  const { base, refresh } = useParking();
  const [confirm, setConfirm] = useState(false);
  const action = useAction();
  const card = useRef(null);
  useEffect(() => {
    // En móvil la reserva aparece encima del mapa, lejos del botón de confirmación.
    if (window.matchMedia('(max-width: 760px)').matches && card.current?.getBoundingClientRect().top < 66) {
      card.current.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }, [booking.id]);
  return <article ref={card} className="panel-card booking-card">
    <div className="pass-heading">
      <div className="flex items-center gap-2">{booking.status === 'CHECKED_IN'
        ? <><QrCode size={20} /> QR de salida</> : <><Ticket size={20} /> Mi reserva</>}</div>
      <h2>{spotName(booking.spot)}</h2>
      <span>{booking.vehicle?.plate} {booking.status === 'ACTIVE' && ' · Llegada antes de ' + formatTime(booking.expiresAt)}</span>
    </div>
    <div className="pass-body">
      <DigitalPass booking={booking} onRefresh={refresh} />
      {booking.status === 'ACTIVE' && <button className="cancel-link" onClick={() => { action.clear(); setConfirm(true); }}>Cancelar reserva</button>}
      <Link className="text-link" to={base + '/historial'}>Ver historial <ArrowRight size={16} /></Link>
    </div>
    {confirm && booking.status === 'ACTIVE' && <Confirm title="¿Cancelar la reserva?" text="El cajón quedará libre y tu pase dejará de funcionar." label="Cancelar reserva"
      action={action} onClose={() => setConfirm(false)} onConfirm={() => action.run('cancelReservation', { reservationId: booking.id }, () => setConfirm(false))} />}
  </article>;
}

function Book({ spot, onBooked }) {
  const { base } = useParking();
  const cars = useResource('myVehicles');
  const [vehicleId, setVehicleId] = useState('');
  const [confirm, setConfirm] = useState(false);
  const action = useAction();
  const vehicle = cars.data?.find(item => item.id === vehicleId) || cars.data?.[0];
  const close = () => { action.clear(); setConfirm(false); };
  function reserve() {
    action.run('createReservation', { input: { spotId: spot.id, vehicleId: vehicle.id } }, () => {
      close();
      onBooked();
    });
  }
  return <article className="panel-card book-box">
    <div className="card-title"><Ticket size={20} /><h2>Tu reserva</h2></div>
    {spot ? <div className="choice"><MapPin size={21} /><div><small>Cajón seleccionado</small><strong>{spotName(spot)}</strong></div></div> :
      <div className="empty-choice"><MapPinned size={34} /><strong>Selecciona un cajón</strong><p>Elige uno de los espacios verdes en el mapa.</p></div>}
    <Loading resource={cars}>
      {vehicle ? <label>Vehículo
        <select value={vehicle.id} onChange={event => setVehicleId(event.target.value)}>
          {cars.data.map(car => <option key={car.id} value={car.id}>{car.brand} {car.model} · {car.plate}</option>)}
        </select>
      </label> : <Link className="text-link" to={base + '/vehiculos'}><CarFront size={18} /> Agregar vehículo <ArrowRight size={16} /></Link>}
    </Loading>
    <button disabled={!spot || !vehicle || cars.loading} className="button button-primary w-full" onClick={() => setConfirm(true)}>Reservar cajón <ArrowRight size={17} /></button>
    {confirm && spot && vehicle && <Modal title="Confirma tu reserva" busy={action.busy} onClose={close}>
      <div className="summary-row"><MapPin size={19} />{spotName(spot)}</div>
      <div className="summary-row"><CarFront size={19} />{vehicle.brand} {vehicle.model} · {vehicle.plate}</div>
      {spot.type === 'ACCESSIBLE' && <p>Este espacio está destinado a personas con movilidad reducida.</p>}
      <p>Revisa tu selección. Al confirmar podrás generar tu pase de entrada.</p>
      <Alert message={action.error} />
      <button className="button button-primary w-full mt-5" disabled={action.busy} onClick={reserve}>{action.busy ? 'Reservando…' : 'Confirmar reserva'}</button>
    </Modal>}
  </article>;
}

function ParkingSuggestion({ schedule, upcoming, recommendation, lots, base, onChoose }) {
  if (schedule.error) return <Alert message={schedule.error} />;
  if (schedule.loading && !schedule.data) return <article className="panel-card">Buscando tu próxima clase…</article>;
  if (!schedule.data?.classes?.length) return <article className="panel-card suggestion-card">
    <div className="card-title"><Building2 size={20} /><h2>Recomendación por horario</h2></div>
    <p>Elige tu grupo y guarda tu horario para recibir una sugerencia de cajón.</p>
    <Link className="text-link" to={base + '/horario'}>Configurar mi horario <ArrowRight size={16} /></Link>
  </article>;
  if (!upcoming) return <article className="panel-card suggestion-card"><h2>Recomendación por horario</h2><p>No hay clases próximas en tu horario registrado.</p></article>;
  if (upcoming.roomCode === noRoom) return <article className="panel-card suggestion-card">
    <h2>{upcoming.subject} · {upcoming.startTime}</h2>
    <p>Falta el aula de esta clase. Confírmala antes de buscar un cajón por horario.</p>
    <Link className="text-link" to={base + '/horario'}>Completar mi horario <ArrowRight size={16} /></Link>
  </article>;
  if (recommendation.error) return <Alert message={recommendation.error} />;
  if (recommendation.loading && !recommendation.data) return <article className="panel-card">Buscando cajón para {upcoming.roomCode}…</article>;
  if (!recommendation.data && lots.loading && !lots.data) return <article className="panel-card">Consultando las zonas…</article>;
  const data = suggestedSpace(recommendation.data, upcoming.roomCode, lots.data);
  if (!data) return <article className="panel-card suggestion-card">
    <div className="card-title"><Building2 size={20} /><h2>Recomendación por horario</h2></div>
    <p>Tu próxima clase es {upcoming.subject}, {upcoming.dayName} a las {upcoming.startTime}, en {upcoming.roomCode}.</p>
    <Alert message={`El aula ${upcoming.roomCode} todavía no está vinculada a una zona. El administrador puede configurarla en “Aulas y zonas”.`} />
  </article>;
  return <article className="panel-card suggestion-card">
    <div className="card-title"><Building2 size={20} /><h2>Cajón sugerido</h2></div>
    <p>{upcoming.subject} · {upcoming.dayName} {upcoming.startTime} · {data.locationName}</p>
    {data.spot ? <>
      <div className="choice"><MapPin size={20} /><div><small>{data.approximate ? 'Referencia' : data.lotName} · {data.zone}</small><strong>Cajón {data.spot.number}</strong></div></div>
      <p>{data.approximate ? 'Zona orientativa según el código de aula. La distancia al edificio está por confirmar.' : 'Administración vinculó esta zona a tu aula.'}</p>
      <button className="button button-secondary w-full" onClick={() => onChoose(data.spot)}>Ver cajón sugerido</button>
    </> : <Alert message={`No hay cajones libres en ${data.zone} para esta sugerencia.`} />}
  </article>;
}

export default function Parking({ passOnly = false, staff = false }) {
  const { base, refresh, live } = useParking();
  const [zone, setZone] = useState('');
  const [selected, setSelected] = useState(null);
  const { lot, lots, spots } = useZone(zone, !passOnly);
  const demoZones = (lots.data || []).filter(item => item.demoKey);
  const active = useResource('myActiveReservation', {}, !staff);
  const booking = active.data;
  const [wasInside, setWasInside] = useState(false);
  const lastStatus = useRef();
  const exited = wasInside && booking === null;
  useEffect(() => {
    if (booking === undefined) return;
    // Al detectar el cambio por consulta de respaldo, actualizar también el mapa y los avisos.
    if (!live && lastStatus.current && lastStatus.current !== booking?.status) refresh();
    lastStatus.current = booking?.status;
    if (booking) setWasInside(booking.status === 'CHECKED_IN');
  }, [booking, live, refresh]);
  // Si la red interrumpe los avisos en vivo, comprobar solo el pase visible,
  // sin bloquear la pantalla ni solapar consultas en conexiones lentas.
  useEffect(() => {
    if (staff || active.loading || (!active.error && (live || !booking))) return;
    const timeout = setTimeout(() => {
      if (!document.hidden && navigator.onLine) active.retry();
    }, 1800);
    return () => clearTimeout(timeout);
  }, [staff, live, booking, active.loading, active.error, active.retry]);
  const schedule = useResource('mySchedule', {}, !staff && !passOnly && !booking);
  const upcoming = nextClass(schedule.data?.classes);
  const recommendation = useResource('parkingRecommendation', { roomCode: upcoming?.roomCode || '' }, !!upcoming && upcoming.roomCode !== noRoom && !staff && !passOnly && !booking);
  const list = spots.data || [];
  const available = list.filter(spot => spot.status === 'AVAILABLE' && (staff || spot.type !== 'STAFF'));
  const choice = available.find(spot => spot.id === selected);
  function chooseRecommendation(spot) {
    if (!spot?.lotId?.id) return;
    setZone(JSON.stringify([spot.lotId.id, spot.zone]));
    setSelected(spot.id);
    if (window.matchMedia('(max-width: 760px)').matches) document.querySelector('.map-panel')?.scrollIntoView({ block: 'start' });
  }
  useEffect(() => {
    function refreshVisible() { if (!document.hidden) refresh(); }
    const interval = setInterval(refreshVisible, 60000);
    document.addEventListener('visibilitychange', refreshVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', refreshVisible);
    };
  }, [refresh]);

  if (passOnly) return <div className="pass-only">
    <Loading resource={active}>
      {booking ? <Reservation booking={booking} /> : <article className="panel-card empty">
        {exited ? <><BadgeCheck size={38} /><h2 role="status">Salida registrada</h2><p>Tu cajón quedó libre. Ya puedes reservar de nuevo.</p></> :
          <><QrCode size={38} /><h2>Sin pase activo</h2><p>Reserva un lugar para generar tu pase de entrada.</p></>}
        <Link to={base} className="button button-primary">Elegir cajón <ArrowRight size={17} /></Link>
      </article>}
    </Loading>
  </div>;

  return <div className="parking-grid">
    <article className="panel-card map-panel">
      <div className="section-head">
        <div className="card-title"><MapPinned size={21} /><h2>Mapa de cajones</h2></div>
        {spots.data && <span className="free-count">{available.length} de {list.length} libres</span>}
      </div>
      <Loading resource={lots}>
        {!lot ? <div className="empty">Todavía no hay zonas publicadas.</div> : <>
          <div className="zone-picker" role="group" aria-label="Zonas del estacionamiento">
            {lots.data.map(item => <button key={item.id} aria-pressed={lot.id === item.id}
              onClick={() => { setZone(item.id); setSelected(null); }}>{item.name}</button>)}
          </div>
          {lot.demoKey && <CampusOverview zones={demoZones} selected={lot.id} onSelect={id => { setZone(id); setSelected(null); }} />}
          <Loading resource={spots}>
            {list.length ? <ParkingMap spots={list} selected={choice?.id} mine={booking?.spot?.id}
              onSelect={id => {
                const next = id === selected ? null : id;
                setSelected(next);
                if (next && window.matchMedia('(max-width: 760px)').matches) {
                  document.querySelector('.book-box')?.scrollIntoView({ block: 'center' });
                }
              }} locked={staff || !!booking || active.data === undefined || !!active.loading || !!spots.loading} /> :
              <div className="empty">No hay cajones publicados en esta zona.</div>}
          </Loading>
          {selected && !choice && spots.data && !booking && <Alert message="El espacio que seleccionaste ya no está libre." />}
          <p className="map-caption">Esquema por número de cajón. Consulta la señalización del plantel para ubicarte.</p>
        </>}
      </Loading>
    </article>
    <aside className="card-stack">
      {staff ? <Link to={base + '/acceso'} className="button button-primary"><ScanLine size={19} /> Control de acceso</Link> : <>
        {exited && <Alert success message="Salida registrada. Tu cajón quedó libre y ya puedes reservar de nuevo." />}
        {!booking && <ParkingSuggestion schedule={schedule} upcoming={upcoming} recommendation={recommendation} lots={lots} base={base} onChoose={chooseRecommendation} />}
        <Loading resource={active}>
          {booking ? <Reservation booking={booking} /> : <Book spot={choice} onBooked={() => setSelected(null)} />}
        </Loading>
      </>}
      <a className="location-link" href={directions} target="_blank" rel="noreferrer">
        <span><strong>CBTis 122</strong><small>Abrir ubicación en Maps</small></span>
        <Navigation size={20} />
      </a>
    </aside>
  </div>;
}
