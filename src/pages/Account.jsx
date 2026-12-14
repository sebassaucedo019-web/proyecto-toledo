import { useState } from 'react';
import { Link } from 'react-router';
import { Bell, BellOff, CarFront, Check, CheckCheck, CircleAlert, Clock3, History, LogIn, LogOut, Pencil, Plus, QrCode, RefreshCw, Save, Ticket, Trash2, UserRound } from 'lucide-react';
import { Alert, Confirm, Loading, Modal, bookingStatus, formatDate, formatTime, roleName, spotName } from '../components/PanelControls';
import { useAction, useParking, useResource } from '../store/ParkingContext';

export function Account() {
  const { user } = useParking();
  const action = useAction();
  const [saved, setSaved] = useState(false);
  const { firstName, lastName, phone } = user.profile || {};
  function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = Object.fromEntries([...form].map(([name, value]) => [name, value.trim()]));
    setSaved(false);
    action.run('updateMyProfile', { input }, () => setSaved(true));
  }
  return <div className="account-grid">
    <article className="panel-card">
      <div className="card-title"><UserRound size={20} /><h2>Mi cuenta</h2></div>
      <dl className="details">
        {[['Usuario', user.username], ['Correo institucional', user.email], ['Tipo de cuenta', roleName[user.role]],
          ['Estado', user.isActive ? 'Activa' : 'Desactivada'], ['Número de control', user.profile?.controlNumber || '—']].map(([key, text]) =>
          <div key={key}><dt>{key}</dt><dd>{text}</dd></div>
        )}
      </dl>
    </article>
    <article className="panel-card">
      <h2>Datos personales</h2>
      <form className="panel-form" onSubmit={save} onChange={() => setSaved(false)}>
        <label>Nombre<input name="firstName" defaultValue={firstName} autoComplete="given-name" required maxLength={60} pattern=".*\S.*" /></label>
        <label>Apellidos<input name="lastName" defaultValue={lastName} autoComplete="family-name" required maxLength={80} pattern=".*\S.*" /></label>
        <label>Teléfono (opcional)<input name="phone" type="tel" defaultValue={phone} autoComplete="tel" maxLength={20} /></label>
        <label>Número de control (opcional)<input name="controlNumber" defaultValue={user.profile?.controlNumber} maxLength={24} /></label>
        <Alert message={action.error} />
        {saved && <Alert success message="Guardamos tus cambios." />}
        <button className="button button-primary" disabled={action.busy}><Save size={17} /> {action.busy ? 'Guardando…' : 'Guardar cambios'}</button>
      </form>
    </article>
  </div>;
}

const kinds = { CAR: 'Automóvil', MOTORCYCLE: 'Motocicleta', BICYCLE: 'Bicicleta' };

function VehicleForm({ vehicle, onClose }) {
  const action = useAction();
  const [invalid, setInvalid] = useState('');
  function submit(event) {
    event.preventDefault();
    const input = Object.fromEntries([...new FormData(event.currentTarget)].map(([name, value]) => [name, value.trim()]));
    input.plate = input.plate.toUpperCase();
    if (Object.values(input).some(value => !value)) return setInvalid('Completa los datos del vehículo.');
    if (vehicle.id) action.run('updateVehicle', { vehicleId: vehicle.id, input }, onClose);
    else action.run('registerVehicle', { input }, onClose);
  }
  return <Modal title={vehicle.id ? 'Editar vehículo' : 'Agregar vehículo'} busy={action.busy} onClose={onClose}>
    <form onSubmit={submit} className="panel-form" onChange={() => setInvalid('')}>
      <div className="pair">
        <label>Marca<input defaultValue={vehicle.brand} name="brand" placeholder="Nissan" maxLength={40} required /></label>
        <label>Modelo<input defaultValue={vehicle.model} name="model" placeholder="Versa" maxLength={48} required /></label>
      </div>
      <label>Tipo<select name="type" disabled={!!vehicle.id} defaultValue={vehicle.type || 'CAR'}>
        {Object.entries(kinds).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select></label>
      <div className="pair">
        <label>Color<input defaultValue={vehicle.color} name="color" maxLength={32} placeholder="Blanco" required /></label>
        <label>Placas<input defaultValue={vehicle.plate} name="plate" maxLength={14} placeholder="ABC-123" autoCapitalize="characters" required /></label>
      </div>
      <Alert message={invalid || action.error} />
      <button className="button button-primary" disabled={action.busy}>{action.busy ? 'Guardando…' : 'Guardar vehículo'}</button>
    </form>
  </Modal>;
}

export function Vehicles() {
  const vehicles = useResource('myVehicles');
  const active = useResource('myActiveReservation');
  const reservedId = active.data?.vehicle?.id;
  const action = useAction();
  const [selected, setSelected] = useState(null);
  const [remove, setRemove] = useState(null);
  return <article className="panel-card">
    <div className="section-head">
      <h2>Vehículos registrados</h2>
      <button className="button button-primary button-small" onClick={() => setSelected({})}><Plus size={17} />Agregar vehículo</button>
    </div>
    {active.error && <Alert message="No pudimos comprobar tu reserva. Actualiza los datos para poder eliminar vehículos." />}
    <Loading resource={vehicles}>
      {!vehicles.data?.length && <div className="empty"><CarFront size={34} />Agrega tu vehículo para poder reservar.</div>}
      {vehicles.data?.map(car => <div className="list-item" key={car.id}>
        <span className="list-icon"><CarFront /></span>
        <div className="list-text">
          <strong>{car.brand} {car.model}</strong><p>{kinds[car.type] || car.type} · {car.color}</p>
          {reservedId === car.id && <small>En uso. Podrás eliminarlo cuando termine la reserva.</small>}
        </div>
        <span className="plate">{car.plate}</span>
        <div className="flex">
          <button className="icon-button" aria-label={'Editar ' + car.plate} onClick={() => setSelected(car)}><Pencil size={18} /></button>
          <button className="icon-button danger-text" aria-label={'Eliminar ' + car.plate}
            disabled={active.loading || !!active.error || reservedId === car.id}
            onClick={() => { action.clear(); setRemove(car); }}><Trash2 size={18} /></button>
        </div>
      </div>)}
    </Loading>
    {selected && <VehicleForm vehicle={selected} onClose={() => setSelected(null)} />}
    {remove && <Confirm title="¿Eliminar vehículo?" text={'Se quitará el vehículo con placas ' + remove.plate + ' de tu cuenta.'}
      label="Eliminar" action={action} onClose={() => setRemove(null)}
      onConfirm={() => action.run('deleteVehicle', { vehicleId: remove.id }, () => setRemove(null))} />}
  </article>;
}

const noticeIcons = { INCIDENT: CircleAlert, ENTRY_REGISTERED: LogIn, EXIT_REGISTERED: LogOut, RESERVATION_CONFIRMED: Ticket, EXPIRING_SOON: Clock3 };

function NoticeMessage({ failed, pending, retry }) {
  const Icon = failed ? BellOff : pending ? CheckCheck : Bell;
  return <div className="notice-message" role={failed ? 'alert' : 'status'}>
    <span className="notice-icon"><Icon size={27} /></span>
    <h3>{failed ? 'No pudimos cargar tus avisos' : pending ? '¡Ya estás al día!' : '¡Todo tranquilo por aquí!'}</h3>
    <p>{failed ? 'Revisa tu conexión y vuelve a intentarlo en un momento.' :
      pending ? 'Leíste todos tus avisos. ¡Que tengas un gran día en el campus!' :
        'Aquí te avisaremos cuando se confirme tu reserva, tu entrada o tu salida.'}</p>
    {failed && <button className="button button-secondary button-small" onClick={retry}><RefreshCw size={16} />Volver a intentar</button>}
  </div>;
}

export function Notifications({ notes }) {
  const { base } = useParking();
  const active = useResource('myActiveReservation');
  const action = useAction();
  const [pending, setPending] = useState(false);
  const items = (notes.data || []).filter(item => !pending || !item.isRead);
  return <div className="card-stack">
    {active.data?.status === 'CHECKED_IN' && <div className="exit-shortcut">
      <div><strong>¿Listo para salir?</strong><p>Muestra tu pase al personal para liberar tu cajón.</p></div>
      <Link className="button button-primary button-small" to={base + '/pase'}><QrCode size={18} />Ver QR de salida</Link>
    </div>}
    <article className="panel-card">
      <div className="section-head"><h2>Avisos del estacionamiento</h2>
        {!notes.error && <button className="text-link" aria-pressed={pending} onClick={() => setPending(!pending)}>{pending ? 'Ver todos' : 'Solo sin leer'}</button>}
      </div>
      <Alert message={action.error} />
      {notes.error ? <NoticeMessage failed retry={notes.retry} /> : <Loading resource={notes}>
        {!items.length && <NoticeMessage pending={pending} />}
        {items.map(item => {
          const Icon = noticeIcons[item.type] || Bell;
          return <div className={item.isRead ? 'list-item read' : item.type === 'INCIDENT' ? 'list-item incident-note' : 'list-item'} key={item.id}>
            <span className="list-icon"><Icon size={20} /></span>
            <div className="list-text"><strong>{item.title}</strong><p>{item.message}</p><small>{formatDate(item.createdAt)} · {formatTime(item.createdAt)}</small></div>
            {!item.isRead && <button className="text-link" disabled={action.busy} onClick={() => action.run('markNotificationAsRead', { notificationId: item.id })}><Check size={16} />Marcar como leído</button>}
          </div>;
        })}
      </Loading>}
    </article>
  </div>;
}

export function Records() {
  const { base } = useParking();
  const history = useResource('myReservationHistory');
  const [filter, setFilter] = useState('');
  const rows = (history.data || []).filter(item => !filter || item.status === filter);
  return <article className="panel-card">
    <div className="section-head">
      <div className="card-title"><History size={20} /><h2>Mis reservaciones</h2></div>
      <select aria-label="Estado de la reservación" value={filter} onChange={event => setFilter(event.target.value)}>
        <option value="">Todos los estados</option>
        {Object.entries(bookingStatus).filter(([value]) => !['ACTIVE','CHECKED_IN'].includes(value)).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
      </select>
    </div>
    <Loading resource={history}>
      {!rows.length && <div className="empty"><Clock3 size={30} />No hay reservaciones para mostrar.</div>}
      {rows.map(row => <div key={row.id} className="list-item">
        <span className="list-icon"><CarFront size={20} /></span>
        <div className="list-text"><strong>{spotName(row.spot)}</strong><p>{formatDate(row.createdAt)} · {formatTime(row.createdAt)} · {row.vehicle?.plate}</p></div>
        <span className="status">{bookingStatus[row.status] || row.status}</span>
        {['CHECKED_IN','ACTIVE'].includes(row.status) && <Link className="text-link" to={base + '/pase'}>Ver reserva</Link>}
      </div>)}
    </Loading>
  </article>;
}
