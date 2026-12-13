import { useState } from 'react';
import { DoorOpen, MapPinned, ShieldCheck } from 'lucide-react';
import { useAction, useParking, useResource, useZone } from '../store/ParkingContext';
import { Alert, Confirm, Loading, Modal, bookingStatus, formatDate, formatTime, roleName, spotName } from '../components/PanelControls';
import { spaces } from '../components/ParkingMap';
import Scanner from '../components/Scanner';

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

function Incident() {
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const action = useAction();
  function submit(event) {
    event.preventDefault();
    setSent(false);
    action.run('reportIncident', { message: message.trim() }, () => { setMessage(''); setSent(true); });
  }
  return <article className="panel-card">
    <h2>Reportar incidencia</h2>
    <form className="panel-form" onSubmit={submit}>
      <label>Descripción<textarea placeholder="Indica la zona, el cajón y lo ocurrido" rows={3} maxLength={500} value={message} onChange={event => { setSent(false); setMessage(event.target.value); }} /></label>
      <button className="button button-secondary" disabled={action.busy || !message.trim()}>Guardar reporte</button>
      <Alert message={action.error || (sent && 'Reporte registrado.')} success={sent} />
    </form>
  </article>;
}

function RegisterExit() {
  const action = useAction();
  const [id, setId] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  return <article className="panel-card">
    <div className="card-title"><DoorOpen size={20} /><h2>Registrar salida</h2></div>
    <form className="panel-form" onSubmit={event => { event.preventDefault(); action.clear(); setConfirm(true); }}>
      <label>Folio de la reserva<input value={id} required pattern="[a-fA-F0-9]{24}" title="Escribe el folio de 24 caracteres" onChange={event => { setId(event.target.value.trim()); setDone(false); }} /></label>
      <p>El estudiante puede mostrarlo desde Mi pase QR después de registrar su entrada.</p>
      <button className="button button-primary" disabled={!id || action.busy}>Registrar salida</button>
      {done && <Alert success message="Salida registrada. El cajón quedó libre." />}
    </form>
    {confirm && <Confirm title="¿Confirmar salida?" text={'Se liberará el cajón de la reserva ' + id + '.'} label="Registrar salida"
      action={action} onClose={() => setConfirm(false)}
      onConfirm={() => action.run('registerExit', { reservationId: id }, () => { setConfirm(false); setDone(true); setId(''); })} />}
  </article>;
}

export function Access() {
  const { preview } = useParking();
  return <div className="account-grid"><Scanner /><div className="card-stack">
    {preview ? <><ReservationList /><Incident /></> : <RegisterExit />}
  </div></div>;
}

function Accounts() {
  const { user, preview } = useParking();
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
    action.run(role ? 'updateUserRole' : 'deactivateUser', { userId: person.id, ...(role && { role }) }, () => {
      setTarget(null);
      setNotice(role ? 'Rol actualizado.' : 'Cuenta desactivada.');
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
        <thead><tr><th>Nombre</th><th>Usuario</th><th>Correo</th><th>Rol</th><th>Estado</th>{preview && <th>Acción</th>}</tr></thead>
        <tbody>{list.map(person => {
          const name = [person.profile?.firstName, person.profile?.lastName].join(' ').trim();
          if (![name, person.username, person.email].join(' ').toLowerCase().includes(search.trim().toLowerCase())) return null;
          const editable = preview && person.isActive && person.id !== user.id && !['1','2','3'].includes(person.id);
          return <tr key={person.id}>
            <td>{name || '—'}</td><td>{person.username}</td><td>{person.email}</td>
            <td>{editable ? <select aria-label={'Rol de ' + name} value={person.role === 'USER' ? 'STUDENT' : person.role} onChange={event => ask(person, event.target.value)}>
              {['STUDENT','GUARD','ADMIN'].map(value => <option key={value} value={value}>{roleName[value]}</option>)}
            </select> : roleName[person.role]}</td>
            <td>{person.isActive ? 'Activa' : 'Desactivada'}</td>
            {preview && <td>{editable ? <button className="text-link danger-text" onClick={() => ask(person)}>Desactivar</button> : person.id === user.id ? 'Tu cuenta' : '—'}</td>}
          </tr>;
        })}</tbody>
      </table></div>
    </Loading>
    {target && <Confirm title={target.role ? '¿Cambiar el rol?' : '¿Desactivar cuenta?'} text={target.person.username + (target.role ? ' tendrá el rol de ' + roleName[target.role] + '.' : ' perderá el acceso a ParkSmart.')}
      label={target.role ? 'Cambiar rol' : 'Desactivar'} action={action} onClose={() => setTarget(null)} onConfirm={confirm} />}
  </article>;
}

function Inventory() {
  const { preview } = useParking();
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
      const args = { name: values.name.trim(), ...(creating ? {} : { lotId: lot.id }) };
      action.run(creating ? 'createParkingLot' : 'updateParkingLot', args, result => { setZone(result.id); open(''); });
    }
  }
  return <article className="panel-card">
    <div className="section-head">
      <div className="card-title"><MapPinned size={20} /><h2>Zonas y cajones</h2></div>
      {preview && <button className="text-link" onClick={() => open('Zona nueva')}>Agregar zona</button>}
    </div>
    <Loading resource={lots}>
      {!lot && <p>No hay estacionamientos disponibles.</p>}
      {lot && <>
        <div className="flex flex-wrap gap-3 items-center my-4">
          <select aria-label="Zona" value={lot.id} onChange={event => setZone(event.target.value)}>
            {lots.data.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          {preview && <button className="text-link" onClick={() => open('Editar zona')}>Renombrar</button>}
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
          {!preview && !lot?.zone && <label>Zona<input name="zone" required maxLength={45} /></label>}
          <label>Tipo<select name="type"><option value="STANDARD">General</option><option value={preview ? 'ACCESSIBLE' : 'DISABLED'}>Accesible</option>{!preview && <option value="STAFF">Personal</option>}</select></label>
        </> : <label>Nombre de zona<input name="name" required pattern=".*\S.*" maxLength={45} defaultValue={editor === 'Editar zona' ? lot?.name : ''} /></label>}
        <Alert message={action.error} />
        <button className="button button-primary" disabled={action.busy}>Guardar</button>
      </form>
    </Modal>}
  </article>;
}

function AccessLog() {
  const logs = useResource('accessLogs');
  return <article className="panel-card">
    <h2>Bitácora de accesos</h2>
    <Loading resource={logs}>
      {!logs.data?.length && <div className="empty">Sin movimientos registrados.</div>}
      {logs.data?.map(item => <div className="list-item" key={item.id}>
        <div className="list-text">
          <strong>{item.reason || item.userId?.username || 'Control de acceso'}</strong>
          {item.spotId && <p>{spotName(item.spotId)}</p>}
          <p>{formatDate(item.createdAt)} · {formatTime(item.createdAt)}</p>
        </div>
        <span className="status">{({ ENTRY: 'Entrada', EXIT: 'Salida', SUCCESS: 'Aceptado', FAILED: 'Rechazado', INCIDENT: 'Reporte' })[item.action || item.status] || item.status}</span>
      </div>)}
    </Loading>
  </article>;
}

export function Administration() {
  const { preview } = useParking();
  const stats = useResource('parkingStatistics');
  const [tab, setTab] = useState('Cuentas');
  const panels = { Cuentas: Accounts, Estacionamiento: Inventory, ...(preview && { Reservas: ReservationList }), Bitácora: AccessLog };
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
