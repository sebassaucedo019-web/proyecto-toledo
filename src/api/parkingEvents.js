// fetch permite usar el mismo encabezado de sesión que GraphQL sin incluirlo en la URL.
export async function readParkingEvents(stream, onEvent, heartbeat) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      heartbeat();
      pending += decoder.decode(value, { stream: true });
      const lines = pending.split('\n');
      pending = lines.pop();
      for (const line of lines) {
        const match = /^data: (ready|reservation|inventory|notification)\r?$/.exec(line);
        if (match) onEvent(match[1]);
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export function watchParking(endpoint, token, onEvent, setLive) {
  const url = new URL('parking-events', new URL(endpoint, window.location.href));
  let current, reconnect, watchdog;
  function stop() {
    clearTimeout(reconnect);
    clearTimeout(watchdog);
    current?.abort();
    current = null;
  }
  async function connect() {
    stop();
    setLive(false);
    if (document.hidden || !navigator.onLine) return;
    const connection = new AbortController();
    current = connection;
    function resetTimeout(ms = 23000) {
      clearTimeout(watchdog);
      watchdog = setTimeout(() => connection.abort(), ms);
    }
    resetTimeout(6000);
    try {
      const response = await fetch(url, {
        headers: { Authorization: 'Bearer ' + token, Accept: 'text/event-stream' },
        signal: connection.signal, cache: 'no-store',
      });
      if (!response.ok || !response.headers.get('content-type')?.startsWith('text/event-stream')) return;
      await readParkingEvents(response.body, event => {
        if (current !== connection) return;
        if (event === 'ready') setLive(true);
        onEvent(event);
      }, () => { if (current === connection) resetTimeout(); });
    } catch {
      // El pase consulta la reserva en segundo plano mientras vuelve el canal.
    } finally {
      if (current === connection) {
        stop();
        setLive(false);
        reconnect = setTimeout(connect, 2000);
      }
    }
  }
  document.addEventListener('visibilitychange', connect);
  window.addEventListener('online', connect);
  window.addEventListener('offline', connect);
  connect();
  return () => {
    stop();
    document.removeEventListener('visibilitychange', connect);
    window.removeEventListener('online', connect);
    window.removeEventListener('offline', connect);
  };
}
