import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, LockKeyhole, Mail, Phone, UserRound } from 'lucide-react';
import { Brand } from './Layout';
import { useAuthStore } from '../store/useAuthStore';
import { emailExample, institutionalEmailHint } from '../api/institutionalEmail';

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

export default function AuthForm({ registration = false }) {
  const authenticate = useAuthStore(state => state.authenticate);
  const resendCode = useAuthStore(state => state.resendCode);
  const [resent, setResent] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [verify, setVerify] = useState('');
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mode = verify ? 'verifyEmail' : registration ? 'register' : 'login';

  async function resend() {
    if (busy) return;
    setBusy(true);
    setResent(false);
    setError('');
    try {
      await resendCode(verify);
      setResent(true);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setResent(false);
    setError('');
    const values = Object.fromEntries(new FormData(event.currentTarget));
    for (const key of Object.keys(values)) {
      if (key !== 'password' && key !== 'confirm') values[key] = values[key].trim();
      if (!values[key].trim() && event.currentTarget.elements.namedItem(key)?.required) {
        return setError('Completa los campos obligatorios sin usar solo espacios.');
      }
    }
    if (registration && !verify) {
      if (values.confirm !== values.password) return setError('Las contraseñas no coinciden.');
      if (values.username.length < 3) return setError('Escribe un usuario de al menos tres caracteres.');
      delete values.confirm;
      if (!values.phone) delete values.phone;
      if (!values.controlNumber) delete values.controlNumber;
    }
    setBusy(true);
    try {
      const signedIn = await authenticate(mode, verify ? { email: verify, code: values.code } : values);
      if (signedIn === 'verified') setVerified(true);
      if (!signedIn) setVerify(values.email);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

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
          <h1 id="form-title">{verify ? 'Confirma tu correo' : registration ? 'Crea tu cuenta' : 'Bienvenido de nuevo'}</h1>
          {!verified && <p>{verify ? 'Escribe el último código enviado a ' + verify + '.' : registration ? 'Regístrate con tu correo del plantel.' : 'Inicia sesión con tu cuenta institucional.'}</p>}
          {verified ? <div className="auth-form">
            <p className="alert-success">Correo verificado. Inicia sesión para continuar.</p>
            <Link className="button button-primary" onClick={() => { setVerified(false); setVerify(''); }} to="/login">Iniciar sesión</Link>
          </div> : <form onSubmit={submit} key={mode} className="auth-form">
            {verify ? <Field name="code" label="Código de verificación" icon={KeyRound} autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="6 dígitos" autoFocus /> : <>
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
            </>}
            {error && <p className="alert-error" role="alert">{error}</p>}
            {resent && <p className="alert-success" role="status">Código reenviado. Revisa tu correo y la carpeta de spam.</p>}
            <button type="submit" className="button button-primary" disabled={busy}>
              {busy ? 'Un momento…' : verify ? 'Verificar correo' : registration ? 'Crear cuenta' : 'Iniciar sesión'} <ArrowRight size={18} />
            </button>
          </form>}
          {verify ? !verified && <div className="flex flex-wrap justify-between gap-3 mt-4">
            <button className="text-link" disabled={busy} onClick={resend}>Reenviar código</button>
            <button className="text-link" disabled={busy} onClick={() => { setVerify(''); setResent(false); setError(''); }}>Cambiar correo</button>
          </div> :
            <p className="auth-switch">{registration ? '¿Ya tienes cuenta?' : '¿Aún no tienes cuenta?'} <Link to={registration ? '/login' : '/registro'}>{registration ? 'Inicia sesión' : 'Crear cuenta'}</Link></p>}
          <Link className="auth-demo" to="/vista-previa">Explorar demo sin cuenta <ArrowRight size={15} /></Link>
        </div>
        <div className="auth-legal"><Link to="/terminos">Términos</Link> · <Link to="/politica-de-uso">Política de uso</Link></div>
      </section>
    </main>
  );
}
