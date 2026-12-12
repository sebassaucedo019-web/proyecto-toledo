import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowUpRight, BadgeCheck, Building2, CarFront, CircleHelp, Clock3,
  ExternalLink, Mail, MapPin, QrCode, RefreshCw, Save, ShieldCheck, UserRound,
  Users, XCircle
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Footer, Header } from '../components/Layout';
import { useAuthStore } from '../store/useAuthStore';
import ParkingMap from '../components/ParkingMap';
import './Dashboard.css';

const campusMapUrl = 'https://www.google.com/maps/search/?api=1&query=CBTis+122+Chihuahua';

const demoUser = {
  username: 'estudiante.demo',
  email: 'vista@ejemplo.invalid',
  role: 'USER',
  isActive: true,
  profile: { firstName: 'Estudiante', lastName: 'Demo', phone: '' }
};

export default function Dashboard({ preview = false }) {
  const storedUser = useAuthStore(state => state.user);
  const user = preview ? demoUser : storedUser;
  const fetchMe = useAuthStore(state => state.fetchMe);
  const updateProfile = useAuthStore(state => state.updateProfile);
  const fetchUsers = useAuthStore(state => state.fetchUsers);
  const deactivateUser = useAuthStore(state => state.deactivateUser);
  const [profile, setProfile] = useState({ firstName: '', lastName: '', phone: '' });
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(!preview);
  const [saving, setSaving] = useState(false);
  const [selectedDemoSpace, setSelectedDemoSpace] = useState(null);
  const [demoPassSpace, setDemoPassSpace] = useState(null);
  const [accountToDeactivate, setAccountToDeactivate] = useState(null);
  const [deactivating, setDeactivating] = useState(false);
  const isAdmin = user?.role === 'ADMIN';
  const demoPassCode = demoPassSpace
    ? `PS-DEMO-122-${String(demoPassSpace).padStart(2, '0')}`
    : '';
  const demoPassPayload = demoPassSpace
    ? JSON.stringify({
      app: 'ParkSmart Campus',
      type: 'demo-pass',
      code: demoPassCode,
      space: String(demoPassSpace).padStart(2, '0'),
      validForAccess: false
    })
    : '';

  async function refresh() {
    setLoading(true);
    setError('');
    try {
      const account = await fetchMe();
      if (account?.profile) {
        setProfile({
          firstName: account.profile.firstName || '',
          lastName: account.profile.lastName || '',
          phone: account.profile.phone || ''
        });
      }
      if (account?.role === 'ADMIN') setUsers(await fetchUsers());
    } catch (cause) {
      setError(cause.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (preview) {
      setProfile({ firstName: demoUser.profile.firstName, lastName: demoUser.profile.lastName, phone: '' });
      setLoading(false);
      return;
    }
    refresh();
  }, [preview]);

  useEffect(() => {
    if (!accountToDeactivate) return undefined;
    const previousFocus = document.activeElement;
    const dialog = document.querySelector('.dash-confirm-modal');
    const buttons = () => [...(dialog?.querySelectorAll('button:not(:disabled)') || [])];
    buttons()[0]?.focus();
    if (!buttons().length) dialog?.focus();
    function handleDialogKey(event) {
      if (event.key === 'Escape' && !deactivating) {
        setAccountToDeactivate(null);
        return;
      }
      if (event.key !== 'Tab') return;
      const available = buttons();
      if (!available.length) return;
      if (event.shiftKey && document.activeElement === available[0]) {
        event.preventDefault();
        available.at(-1).focus();
      } else if (!event.shiftKey && document.activeElement === available.at(-1)) {
        event.preventDefault();
        available[0].focus();
      }
    }
    document.addEventListener('keydown', handleDialogKey);
    return () => {
      document.removeEventListener('keydown', handleDialogKey);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [accountToDeactivate, deactivating]);

  async function save(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (preview) {
      setNotice('Vista previa: estos datos de ejemplo no se guardan.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile(profile);
      setNotice('Tus datos se guardaron correctamente.');
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSaving(false);
    }
  }

  async function disable() {
    if (!accountToDeactivate) return;
    setError('');
    setDeactivating(true);
    try {
      await deactivateUser(accountToDeactivate.id);
      setUsers(await fetchUsers());
      setNotice('La cuenta quedó desactivada.');
    } catch (cause) {
      setError(cause.message);
    } finally {
      setDeactivating(false);
      setAccountToDeactivate(null);
    }
  }

  return (
    <>
      <Header dashboard preview={preview} />
      <main id="main-content" tabIndex={-1} className="container dash-main">
        <section className="dash-welcome">
          <div>
            <span className="eyebrow"><span className="status-dot" /> ESPACIO DE LA COMUNIDAD</span>
            <h1>Hola, {user?.profile?.firstName || user?.username || 'estudiante'}.</h1>
            <p>Consulta tu cuenta y explora la propuesta de estacionamiento del campus.</p>
          </div>
          <span className="dash-demo"><CircleHelp size={16} />{preview ? 'Datos ficticios · solo lectura' : 'Vista de demostración'}</span>
        </section>

        {error && <p className="auth-error dash-alert" role="alert">{error}</p>}
        {notice && <p className="auth-success dash-alert" role="status"><BadgeCheck size={17} />{notice}</p>}

        <section className="dash-parking-layout" aria-labelledby="parking-title">
          <article className="dash-map-card">
            <div className="dash-card-heading">
              <div className="dash-heading-icon"><CarFront size={20} /></div>
              <div><span className="dash-overline">PROPUESTA PARKSMART</span><h2 id="parking-title">Vista del estacionamiento</h2></div>
              <span className="dash-concept-tag">Mapa conceptual</span>
            </div>
            <ParkingMap interactive={preview} selectedSpace={selectedDemoSpace} onSelect={space => { setSelectedDemoSpace(space); setDemoPassSpace(null); }} />
            <div className="dash-map-caption"><span><span className="legend-dot occupied-dot" /> Ocupado en el ejemplo</span><span><span className="legend-dot available-dot" /> Libre en el diagrama</span>{selectedDemoSpace && <span><span className="legend-dot" /> Selección actual</span>}</div>
            <p className="dash-disclaimer">Diagrama esquemático creado para mostrar la interfaz. No es un plano oficial ni indica disponibilidad real del plantel.</p>
            {preview && <div className="dash-demo-selection"><span className="dash-selection-icon"><CarFront size={18} /></span><div><span className="dash-overline">PRUEBA VISUAL</span><strong>{selectedDemoSpace ? `Cajón de ejemplo ${String(selectedDemoSpace).padStart(2, '0')}` : 'Selecciona un cajón libre'}</strong><small>Genera un QR de muestra; no crea una reserva ni abre el acceso.</small></div><button type="button" className="button button-primary button-small" disabled={!selectedDemoSpace} onClick={() => { setDemoPassSpace(selectedDemoSpace); setNotice(`QR de demostración generado para el cajón ${String(selectedDemoSpace).padStart(2, '0')}. No autoriza el acceso.`); }}>Generar QR de prueba</button></div>}
          </article>

          <aside className="dash-campus-card">
            <span className="dash-campus-mark"><Building2 size={19} /> CBTis 122 · Chihuahua</span>
            <span className="eyebrow">UBICACIÓN DEL PLANTEL</span>
            <h2>Tu campus,<br />más cerca.</h2>
            <p><MapPin size={16} /> Calle 20 #9008, División del Norte</p>
            <a href={campusMapUrl} target="_blank" rel="noreferrer" className="button button-secondary dash-map-link">Abrir ubicación <ExternalLink size={16} /></a>
            <div className="dash-data-note"><Clock3 size={16} /><span><strong>Disponibilidad sin conectar</strong><small>Las reservas y el estado de cajones aún no son datos operativos.</small></span></div>
          </aside>
        </section>

        <section className={`dash-qr-card${preview ? ' is-demo' : ''}`} aria-labelledby="qr-title">
          <div className="dash-qr-copy">
            <div className="dash-card-heading">
              <div className="dash-heading-icon"><QrCode size={20} /></div>
              <div><span className="dash-overline">PASE DIGITAL</span><h2 id="qr-title">Acceso con QR</h2></div>
            </div>
            <p>{preview
              ? 'Explora cómo se vería un pase QR. El contenido es ficticio y sirve únicamente para probar el diseño.'
              : 'El pase QR aparecerá cuando el backend pueda emitir y verificar reservas de forma segura.'}</p>
            {preview && <div className="dash-qr-token"><span>CÓDIGO DE PRUEBA</span><strong>{demoPassCode || 'Selecciona un cajón y genera un QR'}</strong></div>}
            <div className="dash-qr-disclaimer"><ShieldCheck size={16} /><span>{preview
              ? 'Este código incluye validForAccess: false. No funciona como boleto ni permite entrar al estacionamiento.'
              : 'Tu cuenta no tiene un pase activo. Los códigos reales necesitarán validación del servidor.'}</span></div>
          </div>
          <div className="dash-qr-visual" aria-live="polite">
            {preview && demoPassSpace
              ? <QRCodeSVG value={demoPassPayload} size={208} level="Q" marginSize={4} title="QR de demostración ParkSmart, no válido para acceso" />
              : <div className="dash-qr-placeholder"><QrCode size={42} /><strong>{preview ? 'Tu QR aparecerá aquí' : 'Pase no disponible'}</strong><span>{preview ? 'Selecciona un cajón libre y genera el QR de prueba.' : 'La emisión se habilitará al conectar el backend.'}</span></div>}
          </div>
        </section>

        <section className="dash-account-section" aria-labelledby="account-title">
          <div className="dash-section-heading"><div><span className="eyebrow">TU ESPACIO PERSONAL</span><h2 id="account-title">Cuenta y perfil</h2></div><button className="button button-secondary button-small" onClick={refresh} disabled={loading}><RefreshCw size={15} />{loading ? 'Actualizando…' : 'Actualizar'}</button></div>
          {loading ? <div className="dash-loading" role="status">Cargando información de tu cuenta…</div> : <div className="dash-account-grid">
            <article className="dash-account-card">
              <div className="dash-card-heading"><div className="dash-heading-icon"><UserRound size={20} /></div><div><span className="dash-overline">INFORMACIÓN DE ACCESO</span><h3>Tu cuenta</h3></div></div>
              <dl className="dash-account-details">
                <div><dt>Correo</dt><dd><Mail size={15} />{user?.email || '—'}</dd></div>
                <div><dt>Tipo de cuenta</dt><dd><span className="badge">{isAdmin ? <ShieldCheck size={14} /> : <UserRound size={14} />}{isAdmin ? 'Administración' : 'Comunidad'}</span></dd></div>
                <div><dt>Estado</dt><dd><span className="dash-account-status"><span className="status-dot" /> Activa</span></dd></div>
              </dl>
            </article>

            <article className="dash-account-card">
              <div className="dash-card-heading"><div className="dash-heading-icon"><UserRound size={20} /></div><div><span className="dash-overline">DATOS PERSONALES</span><h3>Mi perfil</h3></div></div>
              <form className="profile-form dash-profile-form" onSubmit={save}>
                <label htmlFor="profile-first-name">Nombre<input id="profile-first-name" required value={profile.firstName} onChange={event => setProfile({ ...profile, firstName: event.target.value })} autoComplete="given-name" disabled={preview} /></label>
                <label htmlFor="profile-last-name">Apellido<input id="profile-last-name" required value={profile.lastName} onChange={event => setProfile({ ...profile, lastName: event.target.value })} autoComplete="family-name" disabled={preview} /></label>
                <label htmlFor="profile-phone">Teléfono <span>(opcional)</span><input id="profile-phone" type="tel" value={profile.phone} onChange={event => setProfile({ ...profile, phone: event.target.value })} autoComplete="tel" disabled={preview} /></label>
                {preview ? <span className="dash-readonly-note">Los campos se muestran como ejemplo.</span> : <button className="button button-primary" disabled={saving || loading}><Save size={16} />{saving ? 'Guardando…' : 'Guardar cambios'}</button>}
              </form>
            </article>
          </div>}
        </section>

        {isAdmin && !preview && <section className="dash-admin-card" aria-labelledby="admin-title">
          <div className="dash-section-heading"><div><span className="eyebrow">PANEL DE CONTROL</span><h2 id="admin-title">Administración de cuentas</h2></div><span className="dash-user-count"><Users size={16} />{users.filter(account => account.isActive).length} activas</span></div>
          <div className="table-wrap"><table><thead><tr><th>Nombre</th><th>Usuario</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acción</th></tr></thead><tbody>{users.map(account => <tr key={account.id}><td>{[account.profile?.firstName, account.profile?.lastName].filter(Boolean).join(' ') || '—'}</td><td>{account.username}</td><td>{account.email}</td><td>{account.role}</td><td>{account.isActive ? 'Activa' : 'Desactivada'}</td><td>{account.isActive && account.id !== user?.id ? <button className="button button-secondary button-small" onClick={() => setAccountToDeactivate(account)}><XCircle size={15} />Desactivar</button> : account.id === user?.id ? 'Tu cuenta' : '—'}</td></tr>)}</tbody></table></div>
        </section>}

        <div className="dash-next-step"><span><CircleHelp size={18} /></span><div><strong>Una propuesta en desarrollo</strong><p>La interfaz está lista para conectar disponibilidad y reservas cuando el backend y los datos autorizados del plantel estén activos.</p></div><Link to="/quienes-somos" aria-label="Conocer el proyecto"><ArrowUpRight size={19} /></Link></div>
        <footer className="dash-footer"><span>ParkSmart Campus · Proyecto académico</span><Link to="/condiciones">Alcance de esta demostración <ArrowUpRight size={15} /></Link></footer>
      </main>
      {accountToDeactivate && <div className="dash-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !deactivating) setAccountToDeactivate(null); }}>
        <section className="dash-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="deactivate-title" aria-describedby="deactivate-copy" aria-busy={deactivating} tabIndex={-1}>
          <span className="dash-modal-icon"><XCircle size={22} /></span>
          <span className="dash-overline">ADMINISTRACIÓN DE CUENTAS</span>
          <h2 id="deactivate-title">¿Desactivar esta cuenta?</h2>
          <p id="deactivate-copy"><strong>{accountToDeactivate.username}</strong> perderá el acceso al panel. La cuenta se puede revisar desde la lista de usuarios.</p>
          <div className="dash-modal-actions"><button type="button" className="button button-secondary" data-dialog-cancel onClick={() => setAccountToDeactivate(null)} disabled={deactivating}>Cancelar</button><button type="button" className="button button-danger" onClick={disable} disabled={deactivating}>{deactivating ? 'Desactivando…' : 'Desactivar cuenta'}</button></div>
        </section>
      </div>}
      <Footer />
    </>
  );
}
