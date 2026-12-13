import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Phone, ShieldCheck, UserRound } from 'lucide-react';
import { Brand } from './Layout';
import { useAuthStore } from '../store/useAuthStore';
import { emailExample, institutionalDomain, institutionalEmailHint } from '../api/institutionalEmail';
import { useGoogleAccess } from '../api/googleAccess';
import GoogleAccess from './GoogleAccess';

function Field({ name, label, icon: Icon, children, hint, ...props }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="input-wrap">
        <Icon size={18} aria-hidden="true" />
        <input id={name} name={name} required aria-describedby={hint ? name + '-hint' : undefined} {...props} />
        {children}
      </div>
      {hint && <small id={name + '-hint'}>{hint}</small>}
    </div>
  );
}

function PasswordAccess({ registration }) {
  const authenticate = useAuthStore(state => state.authenticate);
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mode = registration ? 'register' : 'login';

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    const values = Object.fromEntries(new FormData(event.currentTarget));
    for (const key of Object.keys(values)) {
      if (key !== 'password' && key !== 'confirm') values[key] = values[key].trim();
      if (!values[key].trim() && event.currentTarget.elements.namedItem(key)?.required) {
        return setError('Completa los campos obligatorios sin usar solo espacios.');
      }
    }
    if (registration) {
      if (values.confirm !== values.password) return setError('Las contraseñas no coinciden.');
      if (values.username.length < 3) return setError('Escribe un usuario de al menos tres caracteres.');
      delete values.confirm;
      if (!values.phone) delete values.phone;
      if (!values.controlNumber) delete values.controlNumber;
    }
    setBusy(true);
    try {
      await authenticate(mode, values);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <h1 id="form-title">{registration ? 'Crea tu cuenta' : 'Bienvenido de nuevo'}</h1>
    <p>{registration ? 'Regístrate con tu correo institucional.' : 'Inicia sesión con tu cuenta institucional.'}</p>
    <form onSubmit={submit} className="auth-form">
      {registration && <>
        <div className="pair">
          <Field name="firstName" label="Nombre" icon={UserRound} autoComplete="given-name" maxLength={60} />
          <Field name="lastName" label="Apellidos" icon={UserRound} autoComplete="family-name" maxLength={80} />
        </div>
        <div className="pair">
          <Field name="username" label="Usuario" icon={UserRound} autoComplete="username" minLength={3} maxLength={32} />
          <Field name="phone" label="Teléfono (opcional)" type="tel" icon={Phone} autoComplete="tel" required={false} minLength={7} maxLength={20} />
        </div>
        <Field name="controlNumber" label="Número de control (opcional)" icon={UserRound} required={false} maxLength={24} />
      </>}
      <Field name="email" label="Correo institucional" type="email" icon={Mail} autoComplete={registration ? 'email' : 'username'} placeholder={emailExample} hint={institutionalEmailHint} />
      <Field name="password" label="Contraseña" icon={LockKeyhole} type={reveal ? 'text' : 'password'} autoComplete={registration ? 'new-password' : 'current-password'} minLength={6} maxLength={registration ? 72 : undefined} placeholder={registration ? 'Mínimo 6 caracteres' : 'Tu contraseña'}>
        <button className="icon-button" type="button" aria-label={reveal ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={reveal} onClick={() => setReveal(value => !value)}>
          {reveal ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </Field>
      {registration && <Field name="confirm" label="Confirma la contraseña" icon={LockKeyhole} type={reveal ? 'text' : 'password'} autoComplete="new-password" minLength={6} maxLength={72} placeholder="Repite tu contraseña" />}
      {error && <p className="alert-error" role="alert">{error}</p>}
      <button type="submit" className="button button-primary" disabled={busy}>
        {busy ? 'Un momento…' : registration ? 'Crear cuenta' : 'Iniciar sesión'} <ArrowRight size={18} />
      </button>
    </form>
    <p className="auth-switch">{registration ? '¿Ya tienes cuenta?' : '¿Aún no tienes cuenta?'} <Link to={registration ? '/login' : '/registro'}>{registration ? 'Inicia sesión' : 'Crear cuenta'}</Link></p>
  </>;
}

function Access({ registration }) {
  const { clientId, loading, error, retry } = useGoogleAccess();
  if (loading || error) return <>
    <h1 id="form-title">Acceso institucional</h1>
    {loading ? <p role="status">Conectando con ParkSmart…</p> : <>
      <p role="alert">{error}</p>
      <button className="button button-primary" onClick={retry}>Reintentar</button>
    </>}
  </>;
  if (!clientId) return <PasswordAccess registration={registration} />;
  return <div className="google-panel">
    <h1 id="form-title">Entra a ParkSmart</h1>
    <p>Selecciona tu cuenta de Google del CBTis 122.</p>
    <div className="account-domain"><ShieldCheck size={18} aria-hidden="true" /> @{institutionalDomain}</div>
    <GoogleAccess clientId={clientId} />
    <p className="first-visit">¿Es tu primera vez? Crearemos tu perfil de estudiante al entrar.</p>
  </div>;
}

export default function AuthForm({ registration = false }) {
  return (
    <main className="auth-page">
      <aside className="auth-art">
        <Brand />
        <div><h2>Tu lugar en<br />el campus.</h2>
          <img src="/campus.png" width="1536" height="1024" alt="" />
        </div>
        <span>CBTis 122 · Chihuahua, Chih.</span>
      </aside>
      <section className="auth-panel" aria-labelledby="form-title">
        <Link to="/" className="text-link"><ArrowLeft size={16} /> Volver al inicio</Link>
        <div className="auth-inner">
          <span className="eyebrow">ParkSmart Campus</span>
          <Access registration={registration} />
        </div>
        <div className="auth-legal"><Link to="/terminos">Términos</Link> · <Link to="/politica-de-uso">Política de uso</Link></div>
      </section>
    </main>
  );
}
