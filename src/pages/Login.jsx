import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ParkingCircle } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { institutionalEmailHint, isInstitutionalEmail } from '../api/institutionalEmail';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore(state => state.login);
  const isLoading = useAuthStore(state => state.isLoading);
  const error = useAuthStore(state => state.error);
  const clearError = useAuthStore(state => state.clearError);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => { clearError(); }, [clearError]);

  async function handleSubmit(event) {
    event.preventDefault();
    clearError();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') || '').trim();
    if (!isInstitutionalEmail(email)) {
      useAuthStore.setState({ error: institutionalEmailHint });
      return;
    }
    try {
      await login({ email, password: form.get('password') });
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
    } catch {
      // El store expone el mensaje recibido del backend.
    }
  }

  return (
    <main className="login-page auth-page">
      <Link to="/" className="login-back text-link"><ArrowLeft size={17} />Volver al inicio</Link>
      <section className="login-card auth-card" aria-labelledby="login-title">
        <div className="login-brand">
          <span className="login-symbol"><ParkingCircle size={34} /></span>
          <span className="brand-name">ParkSmart</span>
          <span className="login-campus">CAMPUS</span>
        </div>
        <div className="login-heading">
          <span className="eyebrow">ACCESO A LA COMUNIDAD</span>
          <h1 id="login-title">Bienvenido de nuevo.</h1>
          <p>Inicia sesión con tu correo institucional.</p>
        </div>
        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-field">
            <label htmlFor="email">Correo institucional</label>
            <div className="input-wrap"><Mail size={18} aria-hidden="true" /><input id="email" name="email" type="email" autoComplete="username" placeholder="tu-correo@cbtis122.edu.mx" required aria-describedby="email-hint" /></div>
            <small id="email-hint" className="field-hint">Se admiten @cbtis122.edu.mx y @dgeti.sems.gob.mx.</small>
          </div>
          <div className="form-field">
            <label htmlFor="password">Contraseña</label>
            <div className="input-wrap"><LockKeyhole size={18} aria-hidden="true" /><input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Tu contraseña" required minLength={6} /><button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={showPassword}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
          </div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button type="submit" className="button button-primary login-submit" disabled={isLoading}>
            {isLoading ? <><span className="button-spinner" aria-hidden="true" />Conectando…</> : <>Iniciar sesión<ArrowRight size={18} /></>}
          </button>
        </form>
        <p className="auth-switch">¿Aún no tienes cuenta? <Link to="/registro">Crear una cuenta</Link></p>
        <div className="auth-preview-callout"><span>¿Solo quieres explorar el diseño?</span><Link to="/vista-previa">Abrir panel de ejemplo <ArrowRight size={15} /></Link></div>
        <div className="login-footer"><span>CBTis 122</span><span>Acceso institucional</span></div>
        <p className="auth-legal">Consulta los <Link to="/terminos">términos</Link> y las <Link to="/condiciones">condiciones</Link> del prototipo académico.</p>
      </section>
    </main>
  );
}
