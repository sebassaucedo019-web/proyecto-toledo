import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { readParking, writeParking } from '../api/parking';
import { endpoint } from '../api/graphqlClient';
import { watchParking } from '../api/parkingEvents';
import { useAuthStore } from './useAuthStore';

const ParkingContext = createContext(null);
const inventory = new Set(['parkingLots', 'parkingRecommendation', 'activeReservations', 'accessLogs', 'parkingStatistics']);
const personal = new Set(['myActiveReservation', 'myReservationHistory', 'myNotifications']);
export const useParking = () => useContext(ParkingContext);

export function ParkingProvider({ children }) {
  const [revision, setRevision] = useState(0);
  const [pass, setPass] = useState(null);
  const { request, user, token, updateProfile } = useAuthStore();
  const [live, setLive] = useState(false);
  const [inventoryRevision, setInventoryRevision] = useState(0);
  const [personalRevision, setPersonalRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    if (!token) return;
    return watchParking(endpoint, token, event => {
      if (event !== 'notification') setInventoryRevision(value => value + 1);
      // También sincroniza al conectar para cubrir un escaneo ocurrido sin red.
      if (event !== 'inventory') setPersonalRevision(value => value + 1);
    }, setLive);
  }, [token]);

  const read = useCallback(async (name, args) => {
    return readParking(request, name, args);
  }, [request]);

  async function mutate(name, args = {}) {
    let result;
    try {
      if (name === 'updateMyProfile') return await updateProfile(args.input);
      else result = await writeParking(request, name, args);
    } catch (error) {
      if (['SPOT_UNAVAILABLE', 'RESERVATION_EXPIRED', 'RESERVATION_ALREADY_EXISTS'].includes(error.code)) refresh();
      throw error;
    }
    if (name === 'generateAccessQr') {
      if (!result.token || !(Date.parse(result.expiresAt) > Date.now())) throw new Error('No se recibió un pase vigente.');
      setPass({ ...result, reservationId: args.reservationId });
    } else {
      if (['cancelReservation', 'createReservation'].includes(name)) setPass(null);
      refresh();
    }
    return result;
  }
  const base = '/dashboard';
  return <ParkingContext.Provider value={{ user, base, read, mutate, revision, refresh, pass, live, inventoryRevision, personalRevision }}>
    {children}
  </ParkingContext.Provider>;
}

// Cada sección conserva sus datos mientras se actualiza y descarta respuestas de otra zona o cuenta.
export function useResource(name, variables = {}, enabled = true) {
  const { read, revision, user, inventoryRevision, personalRevision } = useParking();
  const changes = inventory.has(name) ? inventoryRevision : personal.has(name) ? personalRevision : 0;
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
  }, [key, enabled, name, args, revision, changes, attempt, read]);
  const current = state.key === key ? state : { loading: true };
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  return { ...(enabled ? current : {}), retry };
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
  const lots = useResource('parkingLots', {}, enabled);
  const lot = lots.data?.find(item => item.id === zone) || lots.data?.[0];
  const spots = { data: lot?.spots, loading: lots.loading, error: lots.error, retry: lots.retry };
  return { lots, lot, spots };
}
