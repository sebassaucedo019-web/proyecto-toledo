import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ParkingCircle, FlaskConical } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    // Esta práctica solo conecta las vistas. No autentica ni guarda credenciales.
    navigate('/dashboard');
  }

  return (
    <main className="login-page">
      <Link to="/" className="login-back text-link"><ArrowLeft size={17} /> Volver al inicio</Link>
      <div className="login-card">
        <div className="login-brand"><span className="login-symbol"><ParkingCircle size={34} /></span><span className="brand-name">ParkSmart<span className="status-dot" /></span><span className="login-campus">CAMPUS</span></div>
        <div className="login-heading"><h1>Bienvenido a tu campus.</h1><p>Tu próximo lugar está a un paso.</p></div>
        <form onSubmit={handleSubmit} className="login-form" noValidate>
          <div className="form-field"><label htmlFor="email">Correo electrónico</label><div className="input-wrap"><Mail size={18} /><input id="email" name="email" type="email" autoComplete="off" placeholder="estudiante@campus.edu.mx" aria-describedby="demo-hint" /></div></div>
          <div className="form-field"><label htmlFor="password">Contraseña</label><div className="input-wrap"><LockKeyhole size={18} /><input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="off" placeholder="Escribe una contraseña de ejemplo" aria-describedby="demo-hint" /><button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={showPassword}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>
          <div className="login-demo" id="demo-hint"><FlaskConical size={18} /><p><strong>Acceso de demostración</strong>Puedes entrar sin llenar los campos. No se validan ni se guardan contraseñas.</p></div>
          <button type="submit" className="button button-primary login-submit">Iniciar sesión <ArrowRight size={18} /></button>
        </form>
        <div className="login-footer"><span>CBTis 122</span><span>Proyecto académico · 2026</span></div>
      </div>
      <p className="login-outro">Menos vueltas. Más campus.</p>
    </main>
  );
}
