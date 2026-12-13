import { useEffect, useState } from 'react';
import { graphqlRequest } from './graphqlClient';
import { GOOGLE_CONFIG_QUERY } from './operations';
import { institutionalDomain } from './institutionalEmail';

let pendingConfig;

// El modo de acceso lo decide la API. Un error de red nunca habilita el formulario.
export function useGoogleAccess() {
  const [access, setAccess] = useState({ loading: true });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    pendingConfig ??= graphqlRequest({ query: GOOGLE_CONFIG_QUERY })
      .finally(() => { pendingConfig = null; });
    pendingConfig.then(({ googleClientId }) => {
      if (active) setAccess({ clientId: googleClientId });
    }).catch(() => {
      if (active) setAccess({ error: 'No pudimos conectar con ParkSmart. Vuelve a intentarlo.' });
    });
    return () => { active = false; };
  }, [attempt]);
  return { ...access, retry: () => { setAccess({ loading: true }); setAttempt(n => n + 1); } };
}

let library;
let configuredClient;
let onCredential;

function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  library ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = setTimeout(fail, 15000);
    function fail() {
      clearTimeout(timeout);
      script.remove();
      library = null;
      reject(new Error('No pudimos cargar Google. Revisa tu conexión e inténtalo de nuevo.'));
    }
    script.src = 'https://accounts.google.com/gsi/client?hl=es';
    script.async = true;
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(timeout);
      if (!window.google?.accounts?.id) return fail();
      resolve(window.google.accounts.id);
    };
    document.head.append(script);
  });
  return library;
}

export async function googleButton(clientId, container, callback, signal) {
  const id = await loadGoogle();
  if (signal.aborted || !container.isConnected) return;
  if (configuredClient !== clientId) {
    id.initialize({
      client_id: clientId, hd: institutionalDomain, auto_select: false,
      callback: response => onCredential?.(response.credential),
    });
    configuredClient = clientId;
  }
  onCredential = callback;
  let previousWidth;
  function draw() {
    const width = Math.min(400, container.clientWidth);
    if (!width || width === previousWidth) return;
    previousWidth = width;
    container.replaceChildren();
    id.renderButton(container, {
      type: 'standard', text: 'continue_with', theme: 'outline',
      size: 'large', shape: 'pill', locale: 'es', width,
    });
  }
  draw();
  const observer = new ResizeObserver(draw);
  observer.observe(container);
  signal.addEventListener('abort', () => {
    observer.disconnect();
    if (onCredential === callback) onCredential = undefined;
    container.replaceChildren();
  }, { once: true });
}
