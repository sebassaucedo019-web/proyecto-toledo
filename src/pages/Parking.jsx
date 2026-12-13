import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowRight, BadgeCheck, CarFront, Clock3, MapPin, MapPinned, Navigation, QrCode, ScanLine, Ticket } from 'lucide-react';
import { directions } from '../components/Layout';
import ParkingMap from '../components/ParkingMap';
import { useParking, useResource, useAction, useZone } from '../store/ParkingContext';
import { Alert, Confirm, Loading, Modal, formatTime, spotName } from '../components/PanelControls';

function DigitalPass({ booking, onRefresh }) {
  const action = useAction();
  const { pass, preview } = useParking();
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

  if (inside) return <div className="pass-message"><BadgeCheck size={28} /><strong>Entrada registrada</strong><p>Muestra este folio al personal para registrar tu salida.</p><code>{booking.id}</code></div>;
  if (expired) return <div className="pass-message"><Clock3 /><strong>Tu reservación venció</strong><p>Si sigue activa, cancélala para liberar el cajón.</p><button className="text-link" onClick={onRefresh}>Actualizar</button></div>;
  return <>
    {remaining > 0 ? <div className="qr-area">
      <QRCodeSVG title={preview ? 'Pase de muestra sin validez' : 'Pase personal de acceso'} value={ticket.token} size={236} level="M" marginSize={4} />
      <strong><Clock3 size={16} /> Vence en {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</strong>
      <p>{preview ? 'Cambia a Guardia en la barra de demo para simular la entrada.' : 'Muestra este pase al personal de acceso. Es de un solo uso.'}</p>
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
      <div className="flex items-center gap-2"><Ticket size={20} /> Mi reserva</div>
      <h2>{spotName(booking.spot)}</h2>
      <span>{booking.vehicle?.plate} {booking.status === 'ACTIVE' && ' · Llegada antes de ' + formatTime(booking.expiresAt)}</span>
    </div>
    <div className="pass-body">
      <DigitalPass booking={booking} onRefresh={refresh} />
      {booking.status === 'ACTIVE' && <button className="cancel-link" onClick={() => { action.clear(); setConfirm(true); }}>Cancelar reserva</button>}
      <Link className="text-link" to={base + '/historial'}>Ver historial <ArrowRight size={16} /></Link>
    </div>
    {confirm && <Confirm title="¿Cancelar la reserva?" text="El cajón quedará libre y tu pase dejará de funcionar." label="Cancelar reserva"
      action={action} onClose={() => setConfirm(false)} onConfirm={() => action.run('cancelReservation', { reservationId: booking.id }, () => setConfirm(false))} />}
  </article>;
}

function Book({ spot, onBooked }) {
  const { base, preview } = useParking();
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
      <p>{preview ? 'Esta reserva de ejemplo dura 30 minutos y solo funciona en la demo.' : 'Revisa tu selección. Al confirmar podrás generar tu pase de entrada.'}</p>
      <Alert message={action.error} />
      <button className="button button-primary w-full mt-5" disabled={action.busy} onClick={reserve}>{action.busy ? 'Reservando…' : 'Confirmar reserva'}</button>
    </Modal>}
  </article>;
}

export default function Parking({ passOnly = false, staff = false }) {
  const { base, refresh, preview } = useParking();
  const [zone, setZone] = useState('');
  const [selected, setSelected] = useState(null);
  const { lot, lots, spots } = useZone(zone, !passOnly);
  const active = useResource('myActiveReservation', {}, !staff);
  const list = spots.data || [];
  const available = list.filter(spot => spot.status === 'AVAILABLE' && (staff || spot.type !== 'STAFF'));
  const choice = available.find(spot => spot.id === selected);
  const booking = active.data;
  useEffect(() => {
    if (preview) return;
    function refreshVisible() { if (!document.hidden) refresh(); }
    const interval = setInterval(refreshVisible, 60000);
    document.addEventListener('visibilitychange', refreshVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', refreshVisible);
    };
  }, [preview, refresh]);

  if (passOnly) return <div className="pass-only">
    <Loading resource={active}>
      {booking ? <Reservation booking={booking} /> : <article className="panel-card empty">
        <QrCode size={38} /><h2>Sin pase activo</h2><p>Reserva un lugar para generar tu pase de entrada.</p>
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
      {staff ? <Link to={base + '/acceso'} className="button button-primary"><ScanLine size={19} /> Control de acceso</Link> :
        <Loading resource={active}>
          {booking ? <Reservation booking={booking} /> : <Book spot={choice} onBooked={() => setSelected(null)} />}
        </Loading>}
      <a className="location-link" href={directions} target="_blank" rel="noreferrer">
        <span><strong>CBTis 122</strong><small>Abrir ubicación en Maps</small></span>
        <Navigation size={20} />
      </a>
    </aside>
  </div>;
}
