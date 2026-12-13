import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { googleButton } from '../api/googleAccess';
import { institutionalEmailHint } from '../api/institutionalEmail';
import { useAuthStore } from '../store/useAuthStore';

export default function GoogleAccess({ clientId, landing = false }) {
  const container = useRef(null);
  const navigate = useNavigate();
  const authenticate = useAuthStore(state => state.authenticateGoogle);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let busy = false;
    setError('');
    setStatus('loading');
    async function signIn(credential) {
      if (busy || signal.aborted) return;
      busy = true;
      setError('');
      setStatus('signing-in');
      try {
        await authenticate(credential);
        if (landing && !signal.aborted) navigate('/dashboard', { replace: true });
      } catch (cause) {
        if (signal.aborted) return;
        busy = false;
        setStatus('ready');
        setError(cause.code === 'EMAIL_NOT_ALLOWED' ? institutionalEmailHint : cause.message);
      }
    }
    googleButton(clientId, container.current, signIn, signal).then(() => {
      if (!signal.aborted) setStatus('ready');
    }).catch(() => {
      if (!signal.aborted) setStatus('failed');
    });
    return () => controller.abort();
  }, [clientId, authenticate, landing, navigate, attempt]);

  return <div className="google-access">
    <div className="google-action" aria-busy={status === 'loading' || status === 'signing-in'}>
      <div className="google-button" ref={container} hidden={status === 'signing-in'} />
      {status === 'loading' && <span role="status">Cargando Google…</span>}
      {status === 'signing-in' && <span role="status">Verificando tu cuenta…</span>}
      {status === 'failed' && <div role="alert">
        No se pudo cargar Google.{' '}
        <button className="text-link" onClick={() => setAttempt(n => n + 1)}>Reintentar</button>
      </div>}
    </div>
    {error && <div className="alert-error" role="alert">{error}</div>}
  </div>;
}
