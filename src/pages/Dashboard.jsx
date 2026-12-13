import { useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router';
import {
  Bell, CarFront, History, LogOut, MapPinned, Menu, Navigation,
  QrCode, RefreshCw, ScanLine, ShieldCheck, UserRound, X, ArrowLeft,
} from 'lucide-react';
import { Brand, directions } from '../components/Layout';
import { ParkingProvider, useParking, useResource } from '../store/ParkingContext';
import { useAuthStore } from '../store/useAuthStore';
import { roleName } from '../components/PanelControls';
import Parking from './Parking';
import { Account, Vehicles, Notifications, Records } from './Account';
import { Access, Administration } from './Staff';
import './Dashboard.css';

const links = [
  ['', 'Estacionamiento', MapPinned],
  ['pase', 'Mi pase QR', QrCode],
  ['vehiculos', 'Vehículos', CarFront],
  ['historial', 'Historial', History],
  ['avisos', 'Notificaciones', Bell],
  ['perfil', 'Mi perfil', UserRound],
  ['acceso', 'Control de acceso', ScanLine],
  ['admin', 'Administración', ShieldCheck],
];

function Panel() {
  const { user, base, preview, setRole, refresh, revision } = useParking();
  const logout = useAuthStore(state => state.logout);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const staff = ['ADMIN', 'GUARD'].includes(user.role);
  const student = ['USER', 'STUDENT'].includes(user.role);
  const notes = useResource('myNotifications', {}, student);
  const unread = notes.data?.filter(note => !note.isRead).length || 0;
  const sections = {
    '': <Parking staff={staff} />,
    perfil: <Account />,
    ...(student && { pase: <Parking passOnly />, vehiculos: <Vehicles />, historial: <Records />, avisos: <Notifications notes={notes} /> }),
    ...(staff && { acceso: <Access /> }),
    ...(user.role === 'ADMIN' && { admin: <Administration /> }),
  };
  const pages = links.filter(([id]) => Object.hasOwn(sections, id));
  const section = pathname.slice(base.length + 1).replace(/\/$/, '');
  if (!Object.hasOwn(sections, section)) return <Navigate replace to={base} />;
  const current = pages.find(([key]) => key === section);
  const name = user.profile?.firstName || user.username;
  const initials = (name.slice(0, 1) + (user.profile?.lastName?.slice(0, 1) || '')).toUpperCase();

  function changeRole(event) {
    const role = event.target.value;
    setRole(role);
    navigate(base + ({ STUDENT: '', GUARD: '/acceso', ADMIN: '/admin' })[role], { replace: true });
    setOpen(false);
  }
  function exit() {
    if (!preview) logout();
    navigate('/', { replace: true });
  }
  function navItem([id, title, Icon], compact = false) {
    const label = compact ? ({ '': 'Mapa', admin: 'Gestión', acceso: 'Acceso' })[id] || title : title;
    return <NavLink key={id} end onClick={() => setOpen(false)} to={base + (id ? '/' + id : '')}>
      <Icon size={20} /><span>{label}</span>
      {id === 'avisos' && unread > 0 && <b>{unread}</b>}
    </NavLink>;
  }
  return (
    <div className="workspace" onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }}>
      <a href="#main-content" className="skip-link">Saltar al contenido</a>
      {open && <button aria-label="Cerrar menú" className="drawer-overlay" onClick={() => setOpen(false)} />}
      <aside className={open ? 'rail rail-open' : 'rail'} id="panel-nav">
        <div className="flex items-center justify-between"><Brand /><button aria-label="Cerrar menú" className="icon-button drawer-button" onClick={() => setOpen(false)}><X /></button></div>
        <span className="rail-label">Mi campus</span>
        <nav aria-label="Panel principal">{pages.map(page => navItem(page))}</nav>
        <div className="rail-end">
          <a href={directions} target="_blank" rel="noreferrer"><Navigation size={18} /> Cómo llegar</a>
          <button onClick={exit}>{preview ? <ArrowLeft size={18} /> : <LogOut size={18} />}{preview ? 'Salir de la demo' : 'Cerrar sesión'}</button>
        </div>
      </aside>
      <div className="workspace-body">
        <header className="panel-top">
          <button className="icon-button drawer-button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="panel-nav" aria-label="Abrir menú"><Menu size={22} /></button>
          <span className="panel-campus"><MapPinned size={17} /> CBTis 122 <span>· Chihuahua</span></span>
          <div className="panel-tools">
            <button className="icon-button" aria-label="Actualizar datos" title="Actualizar datos" onClick={refresh}><RefreshCw className="refresh-icon" key={revision} size={18} /></button>
            {student && <Link className="icon-button bell-link" to={base + '/avisos'} aria-label={`Notificaciones, ${unread} sin leer`}><Bell size={20} />{unread > 0 && <i />}</Link>}
            <Link className="top-user" to={base + '/perfil'} aria-label="Mi perfil">
              <span className="avatar">{initials}</span>
              <span><strong>{name}</strong><small>{roleName[user.role] || 'Cuenta'}</small></span>
            </Link>
          </div>
        </header>
        <main className="panel-main" id="main-content" tabIndex={-1}>
          {preview && <div className="preview-bar">
            <div><strong>Demo</strong> <span>Datos de ejemplo. Sin validez de acceso.</span></div>
            <select aria-label="Explorar demo como" value={user.role} onChange={changeRole}>
              <option value="STUDENT">Estudiante</option>
              <option value="GUARD">Guardia</option>
              <option value="ADMIN">Administrador</option>
            </select>
            <button onClick={exit}>Salir</button>
          </div>}
          <div className="panel-title">
            <div>
              <h1>{section ? current[1] : 'Hola, ' + name}</h1>
              {!section && <p>{staff ? 'Consulta el estado de los cajones por zona.' : 'Elige una zona y un cajón libre para reservar tu lugar.'}</p>}
            </div>
            <span className="panel-day">{new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          </div>
          <div key={section + user.id}>{sections[section]}</div>
        </main>
        <nav className="mobile-dock" aria-label="Accesos rápidos">
          {pages.filter(([id]) => !['historial','avisos'].includes(id)).map(page => navItem(page, true))}
        </nav>
      </div>
    </div>
  );
}

export default function Dashboard({ preview = false }) {
  return <ParkingProvider preview={preview}><Panel /></ParkingProvider>;
}
