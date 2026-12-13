import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { readParking, writeParking } from '../api/parking';
import { createDemo } from '../api/demo';
import { useAuthStore } from './useAuthStore';

const ParkingContext = createContext(null);
export const useParking = () => useContext(ParkingContext);

export function ParkingProvider({ preview, children }) {
  const [demo] = useState(() => preview ? createDemo() : null);
  const [role, setRole] = useState('STUDENT');
  const [revision, setRevision] = useState(0);
  const [pass, setPass] = useState(null);
  const { request, user: account, updateProfile } = useAuthStore();
  const user = demo ? demo.account(role) : account;
  const refresh = useCallback(() => setRevision(value => value + 1), []);

  const read = useCallback(async (name, args) => {
    if (demo) return demo.run(name, args);
    return readParking(request, name, args);
  }, [request, demo]);

  async function mutate(name, args = {}) {
    let result;
    try {
      if (demo) result = demo.run(name, { ...args, id: user.id });
      else if (name === 'updateMyProfile') return await updateProfile(args.input);
      else result = await writeParking(request, name, args);
    } catch (error) {
      if (['SPOT_UNAVAILABLE', 'RESERVATION_EXPIRED', 'RESERVATION_ALREADY_EXISTS'].includes(error.code)) refresh();
      throw error;
    }
    if (name === 'generateAccessQr') {
      if (!result.token || !(Date.parse(result.expiresAt) > Date.now())) throw new Error('No se recibió un pase vigente.');
      setPass({ ...result, reservationId: args.reservationId });
    } else {
      if (['cancelReservation', 'registerExit', 'createReservation'].includes(name) || (name === 'validateAccessQr' && result.valid)) setPass(null);
      refresh();
    }
    return result;
  }
  const base = preview ? '/vista-previa' : '/dashboard';
  return <ParkingContext.Provider value={{ user, preview, base, setRole, read, mutate, revision, refresh, pass }}>
    {children}
  </ParkingContext.Provider>;
}

// Cada sección conserva sus datos mientras se actualiza y descarta respuestas de otra zona o cuenta.
export function useResource(name, variables = {}, enabled = true) {
  const { read, revision, user } = useParking();
  const serialized = JSON.stringify(variables);
  const args = useMemo(() => JSON.parse(serialized), [serialized]);
  const key = [user.id, name, serialized].join(':');
  const [state, setState] = useState({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setState(previous => ({ key, loading: true, data: previous.key === key ? previous.data : undefined }));
    read(name, args).then(data => {
      if (active) setState({ key, data });
    }).catch(error => {
      if (active) setState({ key, error: error.message });
    });
    return () => { active = false; };
  }, [key, enabled, name, args, revision, attempt, read]);
  const current = state.key === key ? state : { loading: true };
  return { ...(enabled ? current : {}), retry: () => setAttempt(value => value + 1) };
}

export function useAction() {
  const { mutate } = useParking();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(name, variables, done) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await mutate(name, variables);
      done?.(result);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }
  return { run, error, busy, clear: () => setError('') };
}

export function useZone(zone, enabled = true) {
  const { preview } = useParking();
  const lots = useResource('parkingLots', {}, enabled);
  const lot = lots.data?.find(item => item.id === zone) || lots.data?.[0];
  const sample = useResource('parkingSpots', { lotId: lot?.id }, preview && !!lot);
  const spots = preview ? sample : { data: lot?.spots, loading: lots.loading, error: lots.error, retry: lots.retry };
  return { lots, lot, spots };
}
