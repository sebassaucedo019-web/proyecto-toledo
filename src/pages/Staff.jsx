import { useState } from 'react';
import { DoorOpen, MapPin, MapPinned, Save, Send, ShieldCheck, UserRound } from 'lucide-react';
import { useAction, useParking, useResource, useZone } from '../store/ParkingContext';
import { Alert, Confirm, Loading, Modal, bookingStatus, formatDate, formatTime, roleName, spotName } from '../components/PanelControls';
import { spaces } from '../components/ParkingMap';
import Scanner from '../components/Scanner';
import { GroupSchedules } from './Schedule';
import { classroomCodes, referenceZone } from '../utils/groupSchedule';

function ReservationList() {
  const { user } = useParking();
  const current = useResource('activeReservations');
  const [selected, setSelected] = useState(null);
  const action = useAction();
  const exit = selected?.status === 'CHECKED_IN';
  return <article className="panel-card">
    <div className="card-title"><DoorOpen size={20} /><h2>Reservas vigentes</h2></div>
    <Loading resource={current}>
      {!current.data?.length && <div className="empty">No hay reservas activas.</div>}
      {current.data?.map(item => <div className="list-item" key={item.id}>
        <div className="list-text"><strong>{spotName(item.spot)}</strong><p>{bookingStatus[item.status]} · {item.vehicle?.plate}</p></div>
        {(item.status === 'CHECKED_IN' || user.role === 'ADMIN') && <button className="button button-secondary button-small" onClick={() => { action.clear(); setSelected(item); }}>
          {item.status === 'CHECKED_IN' ? 'Registrar salida' : 'Cancelar reserva'}
        </button>}
      </div>)}
    </Loading>
    {selected && <Confirm title={exit ? '¿Registrar salida?' : '¿Cancelar reserva?'} text={spotName(selected.spot) + ' quedará libre.'}
      label={exit ? 'Registrar salida' : 'Cancelar reserva'} action={action} onClose={() => setSelected(null)}
      onConfirm={() => action.run(exit ? 'registerExit' : 'cancelReservation', { reservationId: selected.id }, () => setSelected(null))} />}
  </article>;
}

function Incident({ recipient }) {
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const action = useAction();
  function submit(event) {
    event.preventDefault();
    if (!message.trim() || action.busy || (recipient && sent)) return;
    const args = { message: message.trim() };
    if (recipient) args.receipt = recipient.receipt;
    action.run(recipient ? 'reportScannedIncident' : 'reportIncident', args, () => {
      setMessage('');
      setSent(true);
    });
  }
  const content = <>
    {recipient ? <div className="choice" role="status">
      <UserRound size={20} /><div><small>Destinatario del reporte</small><strong>{recipient.name}</strong>
        <span>{recipient.zone} · Cajón {recipient.spotNumber}</span></div>
    </div> : <p>Se guarda solo en la bitácora. Para avisar a un alumno, selecciona «Reporte» y escanea su QR.</p>}
    {(!sent || !recipient) && <form className="panel-form" onSubmit={submit}>
      {recipient && <small>Puedes enviar un reporte durante los 10 minutos siguientes a la lectura del pase.</small>}
      <label>{recipient ? 'Mensaje que recibirá el alumno' : 'Descripción'}
        <textarea placeholder={recipient ? 'Ej. Dejaste las luces encendidas. Revisa tu vehículo.' : 'Indica la zona y lo ocurrido'}
          rows={3} required maxLength={500} disabled={action.busy} value={message}
          onChange={event => { setSent(false); setMessage(event.target.value); }} />
      </label>
      <button className={recipient ? 'button button-primary' : 'button button-secondary'} disabled={action.busy || !message.trim()}>
        {recipient && <Send size={17} />}{action.busy ? 'Guardando…' : recipient ? 'Enviar reporte y notificar' : 'Guardar en bitácora'}
      </button>
    </form>}
    <Alert message={action.error || (sent && (recipient ? 'Reporte enviado a ' + recipient.name + '. Ya está en sus notificaciones.' : 'Reporte general guardado.'))} success={sent} />
  </>;
  return recipient ? <article className="panel-card incident-panel"><h2>Reporte al alumno</h2>{content}</article> :
    <details className="panel-card incident-panel"><summary>Reporte general sin QR</summary>{content}</details>;
}

function RegisterExit() {
  const action = useAction();
  const [id, setId] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  return <article className="panel-card">
    <div className="card-title"><DoorOpen size={20} /><h2>Salida por folio</h2></div>
    <form className="panel-form" onSubmit={event => { event.preventDefault(); action.clear(); setConfirm(true); }}>
      <label>Folio de la reserva<input value={id} required pattern="[a-fA-F0-9]{24}" title="Escribe el folio de 24 caracteres" onChange={event => { setId(event.target.value.trim()); setDone(false); }} /></label>
      <p>Si no se puede leer el QR, pide el folio de «Mi pase QR».</p>
      <button className="button button-primary" disabled={!id || action.busy}>Registrar salida</button>
      {done && <Alert success message="Salida registrada. El cajón quedó libre." />}
    </form>
    {confirm && <Confirm title="¿Confirmar salida?" text={'Se liberará el cajón de la reserva ' + id + '.'} label="Registrar salida"
      action={action} onClose={() => setConfirm(false)}
      onConfirm={() => action.run('registerExit', { reservationId: id }, () => { setConfirm(false); setDone(true); setId(''); })} />}
  </article>;
}

export function Access() {
  const [recipient, setRecipient] = useState(null);
  return <div className="account-grid"><Scanner onRecipient={setRecipient} /><div className="card-stack">
    <Incident key={recipient?.receipt || 'general'} recipient={recipient} />
    <RegisterExit />
  </div></div>;
}

function Accounts() {
  const { user } = useParking();
  const users = useResource('users');
  const [target, setTarget] = useState(null);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const action = useAction();
  const list = users.data || [];
  const count = list.filter(person => person.isActive).length;
  function ask(person, role) {
    action.clear();
    setNotice('');
    setTarget({ person, role });
  }
  function confirm() {
    const { person, role } = target;
    action.run(role ? 'updateUserRole' : 'setUserActive', { userId: person.id, ...(role ? { role } : { active: !person.isActive }) }, () => {
      setTarget(null);
      setNotice(role ? 'Rol actualizado.' : person.isActive ? 'Cuenta desactivada.' : 'Cuenta reactivada.');
    });
  }
  return <article className="panel-card">
    <div className="section-head">
      <div className="card-title"><ShieldCheck size={21} /><h2>Cuentas</h2></div>
      <input type="search" placeholder="Buscar por nombre o correo" aria-label="Buscar cuentas" value={search} onChange={event => setSearch(event.target.value)} />
    </div>
    <Alert success message={notice} />
    <Loading resource={users}>
      <p className="my-3">{count} activas · {list.length - count} desactivadas</p>
      <div className="table-wrap"><table>
        <thead><tr><th>Nombre</th><th>Usuario</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acción</th></tr></thead>
        <tbody>{list.map(person => {
          const name = [person.profile?.firstName, person.profile?.lastName].join(' ').trim();
          if (![name, person.username, person.email].join(' ').toLowerCase().includes(search.trim().toLowerCase())) return null;
          const editable = person.id !== user.id && person.role !== 'ADMIN';
          return <tr key={person.id}>
            <td>{name || '—'}</td><td>{person.username}</td><td>{person.email}</td>
            <td>{editable && person.isActive ? <select aria-label={'Rol de ' + name} value={person.role === 'USER' ? 'STUDENT' : person.role} onChange={event => ask(person, event.target.value)}>
              {['STUDENT','GUARD'].map(value => <option key={value} value={value}>{roleName[value]}</option>)}
            </select> : roleName[person.role]}</td>
            <td>{person.isActive ? 'Activa' : 'Desactivada'}</td>
            <td>{editable ? <button className="text-link" onClick={() => ask(person)}>{person.isActive ? 'Desactivar' : 'Reactivar'}</button> : person.id === user.id ? 'Tu cuenta' : '—'}</td>
          </tr>;
        })}</tbody>
      </table></div>
    </Loading>
    {target && <Confirm title={target.role ? '¿Cambiar el rol?' : target.person.isActive ? '¿Desactivar cuenta?' : '¿Reactivar cuenta?'} text={target.person.username + (target.role ? ' tendrá el rol de ' + roleName[target.role] + '.' : target.person.isActive ? ' perderá el acceso a ParkSmart.' : ' podrá volver a iniciar sesión.')}
      label={target.role ? 'Cambiar rol' : target.person.isActive ? 'Desactivar' : 'Reactivar'} action={action} onClose={() => setTarget(null)} onConfirm={confirm} />}
  </article>;
}

function Inventory() {
  const [zone, setZone] = useState('');
  const { lots, lot, spots } = useZone(zone);
  const action = useAction();
  const [editor, setEditor] = useState('');
  const open = value => { action.clear(); setEditor(value); };
  function save(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (editor === 'Cajón nuevo') {
      const input = { type: values.type, number: values.number.trim(), lotId: lot.lotId || lot.id, zone: lot.zone || values.zone?.trim() };
      action.run('createParkingSpot', { input }, () => open(''));
    } else {
      const creating = editor === 'Zona nueva';
      const args = { name: values.name.trim().replace(/\s+/g, ' '), lotId: lot?.lotId, ...(!creating && { zone: lot.zone }) };
      action.run(creating ? 'createParkingZone' : 'renameParkingZone', args, result => { setZone(JSON.stringify([result.id, args.name])); open(''); });
    }
  }
  return <article className="panel-card">
    <div className="section-head">
      <div className="card-title"><MapPinned size={20} /><h2>Zonas y cajones</h2></div>
      <button className="text-link" onClick={() => open('Zona nueva')}>Agregar zona</button>
    </div>
    <Loading resource={lots}>
      {!lot && <p>Agrega una zona para empezar a registrar los cajones del estacionamiento.</p>}
      {lot && <>
        <div className="flex flex-wrap gap-3 items-center my-4">
          <select aria-label="Zona" value={lot.id} onChange={event => setZone(event.target.value)}>
            {lots.data.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          {lot.zone && <button className="text-link" onClick={() => open('Editar zona')}>Renombrar</button>}
          <button className="button button-secondary button-small" onClick={() => open('Cajón nuevo')}>Agregar cajón</button>
        </div>
        {!editor && <Alert message={action.error} />}
        <Loading resource={spots}>
          {!spots.data?.length && <p>Aún no hay cajones en esta zona.</p>}
          <div className="inventory">
            {spots.data?.map(spot => <label key={spot.id}>Cajón {spot.number}
              {['RESERVED', 'OCCUPIED'].includes(spot.status) ? <span className="status">{spaces[spot.status]}</span> :
                <select value={spot.status} disabled={action.busy} onChange={event => action.run('updateParkingSpot', { spotId: spot.id, input: { status: event.target.value } })}>
                  {['AVAILABLE','MAINTENANCE','DISABLED'].map(status => <option key={status} value={status}>{spaces[status]}</option>)}
                </select>}
            </label>)}
          </div>
        </Loading>
      </>}
    </Loading>
    {editor && <Modal title={editor} busy={action.busy} onClose={() => open('')}>
      <form className="panel-form" onSubmit={save}>
        {editor === 'Cajón nuevo' ? <>
          <label>Número del cajón<input name="number" maxLength={8} required pattern=".*\S.*" /></label>
          {!lot?.zone && <label>Zona<input name="zone" required maxLength={45} /></label>}
          <label>Tipo<select name="type"><option value="STANDARD">General</option><option value="DISABLED">Accesible</option><option value="STAFF">Personal</option></select></label>
        </> : <label>Nombre de zona<input name="name" required pattern=".*\S.*" maxLength={45} defaultValue={editor === 'Editar zona' ? lot?.zone : ''} /></label>}
        <Alert message={action.error} />
        <button className="button button-primary" disabled={action.busy}>Guardar</button>
      </form>
    </Modal>}
  </article>;
}

function LocationMappings() {
  const locations = useResource('campusLocations');
  const lots = useResource('parkingLots');
  const action = useAction();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const zones = (lots.data || []).filter(item => item.zone);
  const selected = zones.find(item => item.id === target);
  const existing = locations.data?.find(item => item.code === code.trim().toUpperCase());

  function save(event) {
    event.preventDefault();
    if (!selected) return;
    action.run('mapCampusLocation', {
      input: { code: code.trim().toUpperCase(), name: name.trim(), lotId: selected.lotId, zone: selected.zone },
    }, () => { setCode(''); setName(''); setTarget(''); });
  }

  function edit(item) {
    action.clear();
    setCode(item.code);
    setName(item.name);
    setTarget(JSON.stringify([item.lotId.id, item.zone]));
  }

  return <div className="card-stack">
    <article className="panel-card">
      <div className="card-title"><MapPin size={20} /><h2>Aulas y zonas recomendadas</h2></div>
      <p>Elige el código que aparece en el horario. Tus vínculos tienen prioridad sobre las zonas de referencia del proyecto.</p>
      <p>Como referencia, la zona A agrupa aulas A y J, la B agrupa B, R, S y SUM, y la C agrupa aulas C, laboratorios y talleres. Estas referencias no indican distancias reales.</p>
      {!existing && referenceZone(code.trim()) && <p>Referencia para {code.trim()} · {referenceZone(code.trim())}</p>}
      <Loading resource={lots}>
        {!zones.length ? <div className="empty">Primero registra zonas de estacionamiento.</div> : <form className="panel-form" onSubmit={save}>
          <div className="pair">
            <datalist id="catalog-rooms">{classroomCodes.map(room => <option key={room} value={room} />)}</datalist>
            <label>Código de aula<input list="catalog-rooms" value={code} onChange={event => setCode(event.target.value.toUpperCase())} required maxLength={20} placeholder="J24, LC4, SUM1" /></label>
            <label>Nombre para mostrar<input value={name} onChange={event => setName(event.target.value)} required maxLength={80} placeholder="Aula J24" /></label>
          </div>
          <label>Zona sugerida<select value={target} onChange={event => setTarget(event.target.value)} required>
            <option value="">Selecciona una zona</option>
            {zones.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
          </select></label>
          <Alert message={action.error} />
          <button className="button button-primary" disabled={action.busy || !selected}><Save size={17} />{action.busy ? 'Guardando…' : existing ? 'Actualizar vínculo' : 'Guardar vínculo'}</button>
        </form>}
      </Loading>
    </article>
    <article className="panel-card">
      <h2>Vínculos registrados</h2>
      <Loading resource={locations}>
        {!locations.data?.length && <div className="empty">Aún no hay aulas vinculadas a una zona.</div>}
        {locations.data?.map(item => <div className="list-item" key={item.id}>
          <span className="list-icon"><MapPin size={20} /></span>
          <div className="list-text"><strong>{item.code} · {item.name}</strong><p>{item.lotId?.name} · Zona {item.zone}</p></div>
          <button className="text-link" onClick={() => edit(item)}>Editar</button>
        </div>)}
      </Loading>
    </article>
  </div>;
}

function AccessLog() {
  const logs = useResource('accessLogs');
  return <article className="panel-card">
    <h2>Bitácora de accesos</h2>
    <Loading resource={logs}>
      {!logs.data?.length && <div className="empty">Sin movimientos registrados.</div>}
      {logs.data?.map(item => <div className="list-item" key={item.id}>
        <div className="list-text">
          <strong>{item.reportedBy ? 'Alumno · ' : ''}{item.userId?.username || 'Control de acceso'}</strong>
          {item.reportedBy && <p>Reportó {item.reportedBy.username}</p>}
          {item.reason && <p>{item.reason}</p>}
          {item.spotId && <p>{spotName(item.spotId)}</p>}
          <p>{formatDate(item.createdAt)} · {formatTime(item.createdAt)}</p>
        </div>
        <span className="status">{({ ENTRY: 'Entrada', EXIT: 'Salida', SUCCESS: 'Aceptado', FAILED: 'Rechazado', INCIDENT: 'Reporte' })[item.action || item.status] || item.status}</span>
      </div>)}
    </Loading>
  </article>;
}

export function Administration() {
  const stats = useResource('parkingStatistics');
  const [tab, setTab] = useState('Cuentas');
  const panels = { Cuentas: Accounts, Estacionamiento: Inventory, Horarios: GroupSchedules, 'Aulas y zonas': LocationMappings, Reservas: ReservationList, Bitácora: AccessLog };
  const View = panels[tab];
  return <div className="card-stack">
    <Loading resource={stats}>
      <div className="stat-grid">
        {Object.entries({ total: 'Cajones', available: 'Libres', occupied: 'Ocupados', percentage: 'Ocupación' }).map(([key, text]) =>
          <article key={key} className="panel-card"><small>{text}</small><strong>{key === 'percentage' ? Math.round(stats.data?.total ? 100 * stats.data.occupied / stats.data.total : 0) + '%' : stats.data?.[key]}</strong></article>
        )}
      </div>
    </Loading>
    <div className="zone-picker" role="group" aria-label="Administración">
      {Object.keys(panels).map(title => <button key={title} aria-pressed={title === tab} onClick={() => setTab(title)}>{title}</button>)}
    </div>
    <View />
  </div>;
}
