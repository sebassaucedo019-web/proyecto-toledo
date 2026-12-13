// Sesión de práctica aislada. Solo se mantiene mientras la demo está abierta.
export function createDemo() {
  const time = (minutes = 0) => new Date(Date.now() + minutes * 60000).toISOString();
  let sequence = 100;
  const nextId = () => String(++sequence);
  const people = [
    ['Mariana', 'Torres', 'STUDENT'], ['Luis', 'Vega', 'GUARD'],
    ['Ana', 'Ríos', 'ADMIN'], ['Diego', 'Luna', 'STUDENT'], ['Sofía', 'Lara', 'STUDENT'],
  ].map(([firstName, lastName, role], i) => ({
    id: String(i + 1), username: firstName.toLowerCase() + '.demo', email: `demo${i + 1}@example.invalid`,
    role, profile: { firstName, lastName, phone: '' }, isActive: true, createdAt: time(-14300),
  }));
  const lots = ['Zona A', 'Zona B', 'Zona C'].map((name, i) => ({ name, id: 'ABC'[i] }));
  const spots = lots.flatMap((lot, index) => Array.from({ length: [24, 18, 12][index] }, (_, i) => {
    const number = String(i + 1).padStart(2, '0');
    const status = ['OCCUPIED', 'AVAILABLE', 'OCCUPIED', 'AVAILABLE', 'AVAILABLE', 'RESERVED', 'OCCUPIED', 'AVAILABLE'];
    return {
      lot, number, id: lot.id + '-' + number, type: i === 1 ? 'ACCESSIBLE' : 'STANDARD',
      status: i === 11 ? 'MAINTENANCE' : status[(i + index) % status.length],
    };
  }));
  const vehicles = [{ id: 'v1', brand: 'Nissan', model: 'Versa', plate: 'DEMO-01', color: 'Blanco', type: 'CAR' }];
  const notes = [{ id: 'n1', title: 'Te damos la bienvenida', message: 'Selecciona un cajón libre y crea tu primera reserva de ejemplo.', createdAt: time(-20), isRead: false }];
  const history = [{ id: '90', status: 'COMPLETED', spot: spots[6], vehicle: { ...vehicles[0] }, createdAt: time(-1440), expiresAt: time(-1410) }];
  const logs = [];
  let active = null;
  let pass = null;
  function notify(title, message) {
    notes.unshift({ id: nextId(), title, message, createdAt: time(), isRead: false });
  }
  function finish(status, title) {
    active.status = status;
    active.spot.status = 'AVAILABLE';
    notify(title, 'Se liberó el cajón ' + active.spot.id + '.');
    const result = active;
    active = null;
    pass = null;
    return result;
  }
  function requireBooking(id, status) {
    if (!active || id !== active.id || active.status !== status) throw new Error('No se encontró una reserva válida para esta acción.');
  }
  function operate(name, args) {
    const { vehicleId, reservationId, input } = args;
    if (active?.status === 'ACTIVE' && Date.parse(active.expiresAt) <= Date.now()) finish('EXPIRED', 'Tu reserva venció');
    switch (name) {
      case 'parkingLots': return lots;
      case 'parkingSpots': return spots.filter(spot => spot.lot.id === args.lotId);
      case 'myVehicles': return vehicles;
      case 'myActiveReservation': return active;
      case 'activeReservations': return active ? [active] : [];
      case 'reportIncident': {
        const entry = { id: nextId(), createdAt: time(), status: 'INCIDENT', reason: args.message };
        logs.unshift(entry);
        return entry;
      }
      case 'updateUserRole': return Object.assign(people.find(person => person.id === args.userId), { role: args.role });
      case 'createParkingLot':
      case 'updateParkingLot': {
        if (lots.some(item => item.name.toLowerCase() === args.name.toLowerCase())) throw new Error('Ya existe una zona con ese nombre.');
        if (args.lotId) return Object.assign(lots.find(item => item.id === args.lotId), { name: args.name });
        const lot = { id: nextId(), name: args.name };
        lots.push(lot);
        return lot;
      }
      case 'myReservationHistory': return history.filter(item => item !== active);
      case 'myNotifications': return notes;
      case 'users': return people;
      case 'accessLogs': return logs;
      case 'parkingStatistics': {
        const count = status => spots.filter(spot => spot.status === status).length;
        return { total: spots.length, available: count('AVAILABLE'), occupied: count('OCCUPIED'), reserved: count('RESERVED') };
      }
      case 'updateMyProfile': return Object.assign(people.find(person => person.id === args.id).profile, input);
      case 'deactivateUser': return Object.assign(people.find(person => person.id === args.userId), { isActive: false });
      case 'markNotificationAsRead': return Object.assign(notes.find(item => item.id === args.notificationId), { isRead: true });
      case 'registerVehicle':
      case 'updateVehicle': {
        if (vehicles.some(car => car.plate === input.plate && car.id !== vehicleId)) throw new Error('Ya registraste esas placas.');
        if (vehicleId) return Object.assign(vehicles.find(car => car.id === vehicleId), input);
        const car = { id: nextId(), ...input };
        vehicles.push(car);
        return car;
      }
      case 'deleteVehicle': {
        if (active?.vehicle?.id === vehicleId) throw new Error('El vehículo tiene una reserva vigente.');
        const index = vehicles.findIndex(vehicle => vehicle.id === vehicleId);
        if (index < 0) throw new Error('El vehículo ya no está disponible.');
        return vehicles.splice(index, 1)[0];
      }
      case 'createReservation': {
        const spot = spots.find(item => item.id === input.spotId);
        const vehicle = vehicles.find(item => item.id === input.vehicleId);
        if (active || spot?.status !== 'AVAILABLE' || !vehicle) throw new Error('Revisa tu vehículo y el cajón seleccionado.');
        spot.status = 'RESERVED';
        active = { id: nextId(), status: 'ACTIVE', spot, vehicle: { ...vehicle }, createdAt: time(), expiresAt: time(30) };
        history.unshift(active);
        notify('Reserva confirmada', 'Tu lugar es el ' + spot.id + '. Abre tu pase QR antes de llegar.');
        return active;
      }
      case 'cancelReservation':
        requireBooking(reservationId, 'ACTIVE');
        return finish('CANCELLED', 'Reserva cancelada');
      case 'generateAccessQr':
        requireBooking(reservationId, 'ACTIVE');
        pass = { token: 'DEMO-SIN-VALIDEZ-' + nextId(), expiresAt: time(5) };
        if (pass.expiresAt > active.expiresAt) pass.expiresAt = active.expiresAt;
        return pass;
      case 'validateAccessQr': {
        const valid = !!pass && args.token === pass.token && Date.parse(pass.expiresAt) > Date.now() && active?.status === 'ACTIVE';
        logs.unshift({ id: nextId(), createdAt: time(), status: valid ? 'SUCCESS' : 'FAILED', reason: valid ? 'Entrada de ejemplo' : 'Pase no válido' });
        if (!valid) return { valid: false, message: 'Pase de ejemplo incorrecto, vencido o ya utilizado.' };
        active.status = 'CHECKED_IN';
        active.spot.status = 'OCCUPIED';
        pass = null;
        notify('Entrada registrada', 'La entrada al cajón ' + active.spot.id + ' quedó registrada.');
        return { valid: true, message: 'Entrada registrada en el cajón ' + active.spot.id, reservationId: active.id };
      }
      case 'registerExit':
        requireBooking(reservationId, 'CHECKED_IN');
        logs.unshift({ id: nextId(), createdAt: time(), status: 'SUCCESS', reason: 'Salida de ejemplo' });
        return finish('COMPLETED', 'Salida registrada');
      case 'createParkingSpot': {
        const lot = lots.find(item => item.id === input.lotId);
        const id = lot.id + '-' + input.number;
        if (spots.some(item => item.id === id)) throw new Error('Ya existe ese cajón en esta zona.');
        const spot = { id, lot, number: input.number, type: input.type, status: 'AVAILABLE' };
        spots.push(spot);
        return spot;
      }
      case 'updateParkingSpot': {
        const spot = spots.find(item => item.id === args.spotId);
        if (['OCCUPIED', 'RESERVED'].includes(spot.status)) throw new Error('El cajón está en uso.');
        return Object.assign(spot, input);
      }
      default: throw new Error('Acción de demostración no disponible.');
    }
  }
  return {
    account: role => people.find(person => person.role === role && person.isActive),
    run: (name, args) => structuredClone(operate(name, args)),
  };
}
