import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail,
  ParkingCircle, Phone, UserRound
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { institutionalEmailHint, isInstitutionalEmail } from '../api/institutionalEmail';

export default function Register() {
  const navigate = useNavigate();
  const register = useAuthStore(state => state.register);
  const isLoading = useAuthStore(state => state.isLoading);
  const error = useAuthStore(state => state.error);
  const clearError = useAuthStore(state => state.clearError);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => { clearError(); }, [clearError]);

  async function submit(event) {
    event.preventDefault();
    clearError();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (!isInstitutionalEmail(values.email)) {
      useAuthStore.setState({ error: institutionalEmailHint });
      return;
    }
    if (password.length < 6) return;
    try {
      await register(values);
      navigate('/dashboard', { replace: true });
    } catch {
      // El store expone el mensaje recibido del backend.
    }
  }

  return (
    <main className="login-page auth-page auth-page-register">
      <Link to="/" className="login-back text-link"><ArrowLeft size={17} />Volver al inicio</Link>
      <section className="login-card auth-card register-card" aria-labelledby="register-title">
        <div className="login-brand">
          <span className="login-symbol"><ParkingCircle size={34} /></span>
          <span className="brand-name">ParkSmart</span>
          <span className="login-campus">CAMPUS</span>
        </div>
        <div className="login-heading">
          <span className="eyebrow">CUENTA PARA LA COMUNIDAD</span>
          <h1 id="register-title">Crea tu cuenta.</h1>
          <p>Usa tu correo institucional para registrarte.</p>
        </div>
        <form className="login-form register-form" onSubmit={submit}>
          <div className="register-name-grid">
            <div className="form-field"><label htmlFor="firstName">Nombre</label><div className="input-wrap"><UserRound size={18} aria-hidden="true" /><input id="firstName" name="firstName" required autoComplete="given-name" placeholder="Tu nombre" /></div></div>
            <div className="form-field"><label htmlFor="lastName">Apellido</label><div className="input-wrap"><UserRound size={18} aria-hidden="true" /><input id="lastName" name="lastName" required autoComplete="family-name" placeholder="Tu apellido" /></div></div>
          </div>
          <div className="form-field"><label htmlFor="username">Nombre de usuario</label><div className="input-wrap"><UserRound size={18} aria-hidden="true" /><input id="username" name="username" required minLength={3} maxLength={32} autoComplete="username" placeholder="Por ejemplo, sebas22" /></div></div>
          <div className="form-field"><label htmlFor="register-email">Correo institucional</label><div className="input-wrap"><Mail size={18} aria-hidden="true" /><input id="register-email" name="email" type="email" required autoComplete="email" placeholder="tu-correo@cbtis122.edu.mx" aria-describedby="register-email-hint" /></div><small id="register-email-hint" className="field-hint">Solo @cbtis122.edu.mx o @dgeti.sems.gob.mx.</small></div>
          <div className="register-name-grid register-optional-row">
            <div className="form-field"><label htmlFor="phone">Teléfono <span className="label-optional">(opcional)</span></label><div className="input-wrap"><Phone size={18} aria-hidden="true" /><input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="10 dígitos" /></div></div>
            <div className="form-field"><label htmlFor="register-password">Contraseña</label><div className="input-wrap"><LockKeyhole size={18} aria-hidden="true" /><input id="register-password" name="password" type={showPassword ? 'text' : 'password'} required minLength={6} maxLength={72} autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Mínimo 6 caracteres" aria-describedby="password-hint" /><button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={showPassword}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div><small id="password-hint" className="field-hint">Usa una contraseña que no compartas con otros sitios.</small></div>
          </div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="button button-primary login-submit" disabled={isLoading}>
            {isLoading ? <><span className="button-spinner" aria-hidden="true" />Creando cuenta…</> : <>Crear cuenta<ArrowRight size={18} /></>}
          </button>
        </form>
        <p className="auth-switch">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
        <div className="auth-preview-callout"><span>¿Solo quieres explorar el diseño?</span><Link to="/vista-previa">Abrir panel de ejemplo <ArrowRight size={15} /></Link></div>
        <p className="auth-legal">Este prototipo académico requiere conexión con el servidor para crear cuentas. Consulta <Link to="/terminos">términos</Link> y <Link to="/condiciones">condiciones</Link>.</p>
      </section>
    </main>
  );
}
