import { queries, mutations } from './operations';
import { GraphQLError } from './graphqlClient';

const notices = {
  WELCOME: '¡Te damos la bienvenida a ParkSmart!',
  RESERVATION_CONFIRMED: 'Reservación', RESERVATION_CANCELLED: 'Cancelación',
  EXPIRING_SOON: 'Próximo vencimiento', EXPIRED: 'Reserva vencida',
  ENTRY_REGISTERED: 'Entrada registrada', EXIT_REGISTERED: 'Salida registrada',
};

// El servidor tiene estacionamientos con varias zonas. La interfaz presenta una pestaña por zona.
function groupZones({ parkingLots, parkingSpots }) {
  return parkingLots.flatMap(lot => {
    const zones = new Map();
    const addZone = zone => {
      if (!zones.has(zone)) {
        zones.set(zone, {
          id: JSON.stringify([lot.id, zone]), lotId: lot.id, zone,
          name: parkingLots.length > 1 ? lot.name + ' · ' + zone : zone, spots: [],
          demoKey: lot.demoKey, description: lot.description, totalSpots: lot.totalSpots,
        });
      }
      return zones.get(zone);
    };
    for (const zone of lot.zones || []) addZone(zone);
    for (const spot of parkingSpots) {
      if (spot.lotId?.id !== lot.id) continue;
      const section = addZone(spot.zone);
      section.spots.push({ ...spot, type: spot.type === 'DISABLED' ? 'ACCESSIBLE' : spot.type, lot: { id: lot.id, name: section.name } });
    }
    if (!zones.size) return [{ id: lot.id, lotId: lot.id, name: lot.name, spots: [] }];
    return [...zones.values()];
  });
}

export async function readParking(request, name, variables) {
  if (!Object.hasOwn(queries, name)) throw new Error('Consulta no disponible.');
  const data = await request(queries[name], variables);
  if (name === 'parkingLots') return groupZones(data);
  const result = data[name];
  if (result == null && !['myActiveReservation', 'parkingRecommendation'].includes(name)) throw new Error('No se recibieron datos para esta sección.');
  if (name === 'users') return result.map(user => ({ ...user, profile: { firstName: user.firstName, lastName: user.lastName } }));
  if (name === 'parkingStatistics') {
    try { return JSON.parse(result); } catch { throw new Error('No se pudieron leer las estadísticas.'); }
  }
  if (name === 'myNotifications') return result.map(note => {
    if (note.message === 'Bienvenido a ParkSmart Campus.') {
      return { ...note, type: 'WELCOME', title: notices.WELCOME, message: 'Aquí te avisaremos cuando se confirme tu reserva, tu entrada o tu salida. ¡Que tengas un gran día en el campus!' };
    }
    return { ...note, title: notices[note.type] || 'ParkSmart' };
  });
  return result;
}

export async function writeParking(request, name, args) {
  if (!Object.hasOwn(mutations, name)) throw new Error('Acción no disponible.');
  // La reserva puede haber cambiado en otra pestaña desde que se abrió el formulario.
  if (name === 'createReservation' || name === 'deleteVehicle') {
    const active = await readParking(request, 'myActiveReservation', {});
    if (active && (name === 'createReservation' || active.vehicle?.id === args.vehicleId)) {
      const message = name === 'createReservation' ? 'Ya tienes una reserva activa.' : 'El vehículo tiene una reserva vigente.';
      throw new GraphQLError(message, 'RESERVATION_ALREADY_EXISTS');
    }
  }
  const { input, ...ids } = args;
  const data = await request(mutations[name], { ...ids, ...input });
  if (name === 'validateAccessQr' || name === 'validateExitQr') return { valid: data[name] === true };
  if (!data[name]) throw new Error('No se pudo confirmar el cambio.');
  return data[name];
}
