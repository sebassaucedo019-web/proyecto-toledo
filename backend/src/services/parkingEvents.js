import { checkAuth } from '../utils/auth.js';

// El aviso solo invalida las consultas. Los datos se vuelven a pedir con la sesión de cada persona.
const listeners = new Map();

export function notificationChanged(userId) {
  const owner = String(userId);
  for (const [response, id] of listeners) {
    if (id === owner && !response.destroyed && !response.writableEnded) {
      response.write('data: notification\n\n');
    }
  }
}

export function parkingChanged(userId) {
  const owner = String(userId);
  for (const [response, id] of listeners) {
    if (!response.destroyed && !response.writableEnded) {
      response.write(id === owner ? 'data: reservation\n\n' : 'data: inventory\n\n');
    }
  }
}

export async function parkingEvents(req, res) {
  let account;
  try {
    account = await checkAuth({ req });
  } catch (error) {
    return res.sendStatus(error.extensions?.code === 'UNAUTHENTICATED' ? 401 : 503);
  }
  if (res.destroyed) return;
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'private, no-store, no-transform',
    'X-Accel-Buffering': 'no',
  });
  listeners.set(res, account.id);
  res.write('data: ready\n\n');
  const heartbeat = setInterval(() => res.write(': ping\n\n'), 15000);
  // Reconectar periódicamente vuelve a comprobar la sesión y el estado de la cuenta.
  const renew = setTimeout(() => res.end(), 5 * 60000);
  res.once('close', () => {
    clearInterval(heartbeat);
    clearTimeout(renew);
    listeners.delete(res);
  });
}
