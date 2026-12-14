import { afterAll, beforeAll, expect, jest, test } from '@jest/globals';
import { randomBytes } from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import express from 'express';
import { ApolloServer } from '@apollo/server';
import { OAuth2Client } from 'google-auth-library';

jest.setTimeout(180000);

let db, api, guard, student, admin, lot, studentVehicle;
const domain = 'campus.example.invalid';
const password = randomBytes(14).toString('hex');
const address = (name) => name + '@' + domain;

async function run(query, variables = {}, token) {
  const { body } = await api.executeOperation(
    { query, variables },
    {
      contextValue: { req: { headers: token ? { authorization: 'Bearer ' + token } : {} } },
    },
  );
  if (body.kind !== 'single') throw new Error('Respuesta inesperada');
  return body.singleResult;
}
const login = (name) =>
  run('mutation($email:String!,$password:String!){login(email:$email,password:$password){token user{id}}}', {
    email: address(name),
    password,
  });
const signup = (name) =>
  run(
    'mutation($user:String!,$email:String!,$password:String!){register(username:$user,email:$email,password:$password,name:"Prueba",lastName:"Local"){token user{id}}}',
    { user: name, email: address(name), password },
  );
const place = (number) =>
  mongoose.models.ParkingSpot.create({ lotId: lot.id, spotNumber: number, zone: 'A' });
const reserve = (spot) =>
  run('mutation($spot:ID!,$vehicle:ID!){createReservation(spotId:$spot,vehicleId:$vehicle){id}}',
    { spot: spot.id, vehicle: studentVehicle.id }, student);
const cancel = (id) => run('mutation($id:ID!){cancelReservation(reservationId:$id)}', { id }, student);
const issue = async (id) =>
  (await run('mutation($id:ID!){generateAccessQr(reservationId:$id){qrData expiresAt}}', { id }, student))
    .data.generateAccessQr;
const scan = (qr) => run('mutation($qr:String!){validateAccessQr(qrCode:$qr)}', { qr: qr.qrData }, guard);
const scanExit = (qr, session = guard) => run('mutation($qr:String!){validateExitQr(qrCode:$qr)}', { qr: qr.qrData }, session);
const readPass = (qr, action, session = guard) => run(
  'mutation($qr:String!,$action:ScanAction!){scanParkingPass(qrCode:$qr,action:$action){name zone spotNumber receipt}}',
  { qr: qr.qrData, action }, session);
const reportPass = (receipt, message, session = guard) => run(
  'mutation($receipt:String!,$message:String!){reportScannedIncident(receipt:$receipt,message:$message)}',
  { receipt, message }, session);
const codeOf = (result) => result.errors?.[0]?.extensions?.code;

beforeAll(async () => {
  db = await MongoMemoryServer.create({
    binary: { version: '8.0.12' },
    instance: { ip: '127.0.0.1', dbName: 'parksmart_test' },
  });
  const uri = db.getUri('parksmart_test');
  if (!uri.startsWith('mongodb://127.0.0.1:')) throw new Error('Se requiere MongoDB aislado');
  Object.assign(process.env, {
    MONGODB_URI: uri,
    JWT_SECRET: randomBytes(32).toString('hex'),
    INSTITUTIONAL_EMAIL_DOMAIN: domain,
    GOOGLE_CLIENT_ID: '',
    QR_TTL_MINUTES: '15',
    RESERVATION_TTL_MINUTES: '30',
  });
  const { resolvers } = await import('../src/graphql/resolvers/index.js');
  const { typeDefs } = await import('../src/graphql/typeDefs/index.js');
  await mongoose.connect(uri);
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  api = new ApolloServer({ typeDefs, resolvers });
  await api.start();
  lot = await mongoose.models.ParkingLot.create({ name: 'Pruebas', totalSpots: 8 });
  for (const role of ['STUDENT', 'GUARD', 'ADMIN']) {
    await mongoose.models.User.create({
      name: 'Prueba',
      lastName: 'Local',
      role,
      username: role,
      email: address(role),
      password,
    });
  }
  admin = (await login('ADMIN')).data.login.token;
  guard = (await login('GUARD')).data.login.token;
  student = (await login('STUDENT')).data.login.token;
  const studentAccount = await mongoose.models.User.findOne({ role: 'STUDENT' });
  studentVehicle = await mongoose.models.Vehicle.create({
    userId: studentAccount._id, brand: 'Nissan', model: 'Versa', color: 'Azul', plates: 'TEST-01',
  });
});

afterAll(async () => {
  await api?.stop();
  await mongoose.disconnect();
  await db?.stop();
});

test('registro institucional crea la cuenta y sesión sin código', async () => {
  const result = await signup('alumno');
  expect(result.errors).toBeUndefined();
  expect(result.data.register.token).toBeTruthy();
  expect((await login('alumno')).data.login.user.id).toBe(result.data.register.user.id);
});

test('registro y acceso rechazan correos fuera del dominio institucional', async () => {
  const registration = await run(
    'mutation($user:String!,$email:String!,$password:String!){register(username:$user,email:$email,password:$password,name:"Prueba",lastName:"Local"){token}}',
    { user: 'externo', email: 'externo@example.com', password },
  );
  expect(codeOf(registration)).toBe('EMAIL_NOT_ALLOWED');
  const loginAttempt = await run(
    'mutation($email:String!,$password:String!){login(email:$email,password:$password){token}}',
    { email: 'externo@example.com', password },
  );
  expect(codeOf(loginAttempt)).toBe('EMAIL_NOT_ALLOWED');
});

test('una cuenta antigua entra sin requerir verificación por código', async () => {
  await mongoose.models.User.create({
    name: 'Pendiente', lastName: 'Anterior', username: 'pendiente', email: address('pendiente'),
    password,
  });
  const result = await login('pendiente');
  expect(result.data.login.token).toBeTruthy();
  expect((await mongoose.models.User.findOne({ username: 'pendiente' })).isActive).toBe(true);
});

test('el alumno guarda su horario y obtiene un cajón libre asociado al aula', async () => {
  const classes = [{ subject: 'Matemáticas', roomCode: 'J24', dayOfWeek: 0, startTime: '07:30', endTime: '08:30' }];
  const saved = await run(
    'mutation($term:String!,$group:String!,$classes:[ScheduleEntryInput!]!){updateMySchedule(term:$term,group:$group,classes:$classes){term group classes{subject roomCode dayOfWeek startTime endTime}}}',
    { term: '2026-1', group: '2A', classes },
    student,
  );
  expect(saved.data.updateMySchedule.group).toBe('2A');
  expect(saved.data.updateMySchedule.classes[0].roomCode).toBe('J24');

  const spot = await place('REC-01');
  const mapped = await run(
    'mutation($code:String!,$name:String!,$lot:ID!,$zone:String!){mapCampusLocation(code:$code,name:$name,lotId:$lot,zone:$zone){code zone lotId{id}}}',
    { code: 'J24', name: 'Aula J24', lot: lot.id, zone: 'A' },
    admin,
  );
  expect(mapped.data.mapCampusLocation.code).toBe('J24');
  const recommendation = await run(
    'query($room:String!){parkingRecommendation(roomCode:$room){roomCode locationName zone spot{id spotNumber zone lotId{id}}}}',
    { room: 'J24' },
    student,
  );
  expect(recommendation.data.parkingRecommendation.spot.id).toBe(spot.id);
  expect(recommendation.data.parkingRecommendation.spot.zone).toBe('A');
});

test('el backend rechaza clases traslapadas en el horario', async () => {
  const result = await run(
    'mutation($classes:[ScheduleEntryInput!]!){updateMySchedule(term:"2026-1",group:"2A",classes:$classes){group}}',
    { classes: [
      { subject: 'Una', roomCode: 'A6', dayOfWeek: 1, startTime: '08:00', endTime: '09:00' },
      { subject: 'Dos', roomCode: 'B12', dayOfWeek: 1, startTime: '08:30', endTime: '09:30' },
    ] },
    student,
  );
  expect(codeOf(result)).toBe('SCHEDULE_CONFLICT');
});

test('la simulación de estacionamiento crea exactamente 50 cajones en tres zonas y se puede repetir sin duplicar', async () => {
  const { seedDemoParking } = await import('../src/scripts/seedParking.js');
  const first = await seedDemoParking();
  const second = await seedDemoParking();
  expect(first.spots).toBe(50);
  expect(first.lot.zones).toEqual(['Norte', 'Central', 'Talleres']);
  expect(second.spots).toBe(50);
  expect(await mongoose.models.CampusLocation.countDocuments({ lotId: first.lot._id })).toBe(3);
  expect(await mongoose.models.ParkingSpot.countDocuments({ lotId: first.lot._id, status: 'AVAILABLE' })).toBe(50);
});
test('dos reservas simultáneas conservan un solo espacio ocupado', async () => {
  const spots = await Promise.all([place('A-01'), place('A-02')]);
  const results = await Promise.all(spots.map(reserve));
  const ok = results.filter((r) => r.data?.createReservation);
  expect(ok).toHaveLength(1);
  expect(results.map(codeOf)).toContain('RESERVATION_ALREADY_EXISTS');
  const states = await mongoose.models.ParkingSpot.find({ _id: { $in: spots.map((s) => s.id) } }).distinct(
    'status',
  );
  expect(states.sort()).toEqual(['AVAILABLE', 'RESERVED']);
  expect((await cancel(ok[0].data.createReservation.id)).data.cancelReservation).toBe(true);
});

test('el servidor exige vehículo y persiste una copia de la placa para el historial', async () => {
  const spot = await place('A-00');
  expect(codeOf(await run('mutation($spot:ID!){createReservation(spotId:$spot){id}}', { spot: spot.id }, student)))
    .toBe('VEHICLE_REQUIRED');
  const created = (await reserve(spot)).data.createReservation;
  await mongoose.models.Vehicle.updateOne({ _id: studentVehicle._id }, { plates: 'TEST-02' });
  const historyQuery = 'query{myActiveReservation{vehicle{id plates}spot{lotId{name}}}}';
  const result = await run(historyQuery, {}, student);
  expect(result.data.myActiveReservation.vehicle.id).toBe(studentVehicle.id);
  expect(result.data.myActiveReservation.vehicle.plates).toBe('TEST-01');
  expect(result.data.myActiveReservation.spot.lotId.name).toBe('Pruebas');
  expect((await cancel(created.id)).data.cancelReservation).toBe(true);
});

test('dos administradores no pueden duplicar un cajón en el mismo lugar', async () => {
  const lot = await mongoose.models.ParkingLot.create({ name: 'Zona sin duplicados', zones: ['A'] });
  const mutation = 'mutation($id:ID!){createParkingSpot(lotId:$id,zone:"A",spotNumber:"A-99",type:"STANDARD"){id}}';
  const results = await Promise.all([run(mutation, { id: lot.id }, admin), run(mutation, { id: lot.id }, admin)]);
  expect(results.filter(result => result.data?.createParkingSpot)).toHaveLength(1);
  expect(results.map(codeOf)).toContain('SPOT_EXISTS');
  expect(await mongoose.models.ParkingSpot.countDocuments({ lotId: lot.id, zone: 'A', spotNumber: 'A-99' })).toBe(1);
});

test('cajones de estacionamientos inactivos no aparecen ni se reservan', async () => {
  const totalBefore = JSON.parse((await run('{parkingStatistics}')).data.parkingStatistics).total;
  const closed = await mongoose.models.ParkingLot.create({ name: 'Cerrado', isActive: false, zones: ['X'] });
  const spot = await mongoose.models.ParkingSpot.create({ lotId: closed.id, zone: 'X', spotNumber: 'X-01' });
  const data = await run('{availableSpots{id} parkingStatistics}', {}, student);
  expect(data.data.availableSpots.some(item => item.id === spot.id)).toBe(false);
  const after = JSON.parse(data.data.parkingStatistics);
  expect(after.total).toBe(totalBefore);
  expect(codeOf(await reserve(spot))).toBe('SPOT_UNAVAILABLE');
});

test('el pase renovado reemplaza al anterior y dos lectores registran una sola entrada', async () => {
  const spot = await place('A-03');
  const { id } = (await reserve(spot)).data.createReservation;
  const old = await issue(id);
  const fresh = await issue(id);
  expect((await scan(old)).errors).toBeDefined();
  const reads = await Promise.all([scan(fresh), scan(fresh)]);
  expect(reads.filter((r) => r.data?.validateAccessQr)).toHaveLength(1);
  expect(await mongoose.models.AccessLog.countDocuments({ action: 'ENTRY', spotId: spot.id })).toBe(1);
  expect(codeOf(await reserve(await place('A-04')))).toBe('RESERVATION_ALREADY_EXISTS');
  const exit = await run('mutation($id:ID!){registerExit(reservationId:$id)}', { id }, guard);
  expect(exit.data.registerExit).toBe(true);
  const rows = (await run('{accessLogs{action userId{id} spotId{id}}}', {}, guard)).data.accessLogs;
  expect(
    rows
      .filter((r) => r.spotId.id === spot.id)
      .map((r) => r.action)
      .sort(),
  ).toEqual(['ENTRY', 'EXIT']);
});

test('mismo pase para salir después del TTL, sin exponerlo a personal ni permitir doble salida', async () => {
  const spot = await place('D-01');
  const { id } = (await reserve(spot)).data.createReservation;
  const old = await issue(id);
  const qr = await issue(id);
  const current = () => run('{myActiveReservation { id status exitQr }}', {}, student);
  expect((await current()).data.myActiveReservation.exitQr).toBeNull();
  expect(codeOf(await scanExit(qr))).toBe('INVALID_EXIT_QR');
  expect((await scan(qr)).data.validateAccessQr).toBe(true);
  expect(codeOf(await scan(qr))).toBe('QR_ALREADY_USED');
  expect(codeOf(await scanExit(qr, student))).toBe('FORBIDDEN');
  expect(codeOf(await scanExit(old))).toBe('INVALID_EXIT_QR');
  expect((await run('{activeReservations { id exitQr }}', {}, admin)).data.activeReservations
    .find(item => item.id === id).exitQr).toBeNull();
  await mongoose.models.QRCode.deleteMany({ reservationId: id });
  await mongoose.models.Reservation.updateOne({ _id: id }, { endTime: new Date(Date.now() - 3600000) });
  expect((await current()).data.myActiveReservation).toMatchObject({ status: 'CHECKED_IN', exitQr: qr.qrData });
  const exits = await Promise.all([scanExit(qr), scanExit(qr, admin)]);
  expect(exits.filter(r => r.data?.validateExitQr)).toHaveLength(1);
  expect((await current()).data.myActiveReservation).toBeNull();
  expect((await mongoose.models.ParkingSpot.findById(spot.id)).status).toBe('AVAILABLE');
  expect(await mongoose.models.AccessLog.countDocuments({ action: 'EXIT', spotId: spot.id })).toBe(1);
  expect(codeOf(await scanExit(qr))).toBe('INVALID_EXIT_QR');
  const next = (await reserve(spot)).data.createReservation;
  expect(codeOf(await scanExit(qr))).toBe('INVALID_EXIT_QR');
  await cancel(next.id);
});

test.each([true, false])('las entradas antiguas recuperan el QR de salida con referencia previa %s', async hasQr => {
  const spot = await place(hasQr ? 'L-01' : 'L-02');
  const { id } = (await reserve(spot)).data.createReservation;
  const old = await issue(id);
  expect((await scan(old)).data.validateAccessQr).toBe(true);
  await mongoose.models.Reservation.updateOne({ _id: id }, {
    $unset: { exitQrHash: 1, ...(!hasQr && { currentQrId: 1 }) },
    $set: { endTime: new Date(Date.now() - 3600000) },
  });
  await mongoose.models.QRCode.deleteMany({ reservationId: id });
  const read = async token => (await run('{myActiveReservation {exitQr}}', {}, token)).data.myActiveReservation;
  const qr = { qrData: (await read(student)).exitQr };
  expect(qr.qrData).toMatch(/^[a-f0-9]{24}\|[a-f0-9]{32}$/);
  expect((await read(student)).exitQr).toBe(qr.qrData);
  expect(await read(guard)).toBeNull();
  expect(codeOf(await scanExit({ qrData: id + '|' + '0'.repeat(32) }))).toBe('INVALID_EXIT_QR');
  expect((await scanExit(qr)).data.validateExitQr).toBe(true);
  expect(await read(student)).toBeNull();
  expect(codeOf(await scanExit(qr))).toBe('INVALID_EXIT_QR');
  expect((await mongoose.models.ParkingSpot.findById(spot.id)).status).toBe('AVAILABLE');
});

test('los avisos antiguos sin tipo no impiden consultar ni marcar como leído', async () => {
  const { user, token } = (await signup('avisos')).data.register;
  const userId = new mongoose.Types.ObjectId(user.id);
  const legacy = { userId, message: 'Aviso antiguo', isRead: false, createdAt: new Date() };
  const { insertedId } = await mongoose.models.Notification.collection.insertOne(legacy);
  await mongoose.models.Notification.collection.insertOne({ ...legacy, _id: new mongoose.Types.ObjectId(), type: null });
  const list = async () => (await run('{myNotifications {id type message isRead createdAt}}', {}, token)).data.myNotifications;
  const rows = await list();
  expect(rows.map(note => note.type).sort()).toEqual(['GENERAL', 'GENERAL', 'WELCOME']);
  await run('mutation($id:ID!){markNotificationAsRead(notificationId:$id)}', {id: insertedId.toString()}, token);
  expect((await list()).find(note => note.id === insertedId.toString()).isRead).toBe(true);
});

test('los dos dispositivos reciben el aviso de entrada y salida sin recargar ni revelar datos del pase', async () => {
  const { parkingEvents } = await import('../src/services/parkingEvents.js');
  const server = express().get('/parking-events', parkingEvents).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/parking-events';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  async function connect(token) {
    const res = await fetch(url, { headers: { Authorization: 'Bearer ' + token }, signal: controller.signal });
    const stream = res.body.getReader();
    let pending = '';
    const next = async () => {
      while (!pending.includes('\n\n')) {
        const { value, done } = await stream.read();
        if (done) throw new Error('Canal cerrado antes del aviso');
        pending += new TextDecoder().decode(value);
      }
      const end = pending.indexOf('\n\n');
      const event = pending.slice(0, end);
      pending = pending.slice(end + 2);
      return event;
    };
    expect(await next()).toBe('data: ready');
    return next;
  }
  try {
    expect((await fetch(url)).status).toBe(401);
    const { id } = (await reserve(await place('D-02'))).data.createReservation;
    const qr = await issue(id);
    const [personal, inventory] = await Promise.all([connect(student), connect(guard)]);
    for (const operation of [scan, scanExit]) {
      expect((await operation(qr)).errors).toBeUndefined();
      expect(await personal()).toBe('data: reservation');
      expect(await inventory()).toBe('data: inventory');
      if (operation === scan) {
        const recipient = (await readPass(qr, 'REPORT')).data.scanParkingPass;
        expect((await reportPass(recipient.receipt, 'Prueba de aviso privado')).data.reportScannedIncident).toBe(true);
        expect(await personal()).toBe('data: notification');
      }
    }
  } finally {
    clearTimeout(timeout);
    controller.abort();
    server.closeAllConnections();
    server.close();
  }
});

test('renovación inmediata tras vencer el QR aunque siga guardado', async () => {
  const spot = await place('A-05');
  const { id } = (await reserve(spot)).data.createReservation;
  const first = await issue(id);
  await mongoose.models.QRCode.updateOne({ reservationId: id }, { expiresAt: new Date(Date.now() - 1000) });
  expect((await scan(first)).errors).toBeDefined();
  const renewed = await issue(id);
  expect((await scan(renewed)).data.validateAccessQr).toBe(true);
  await run('mutation($id:ID!){registerExit(reservationId:$id)}', { id }, guard);
});

test('una reserva vencida no permite entrar y libera su lugar una sola vez', async () => {
  const spot = await place('A-06');
  const { id } = (await reserve(spot)).data.createReservation;
  const qr = await issue(id);
  await mongoose.models.Reservation.updateOne({ _id: id }, { endTime: new Date(Date.now() - 3000) });
  expect(codeOf(await scan(qr))).toBe('RESERVATION_EXPIRED');
  const { expireReservations } = await import('../src/services/expiration.js');
  expect((await Promise.all([expireReservations(), expireReservations()])).sort()).toEqual([0, 1]);
  expect((await mongoose.models.ParkingSpot.findById(spot.id)).status).toBe('AVAILABLE');
});

test('sin sesión no se pueden consultar los cajones ni las reservas', async () => {
  expect(codeOf(await run('{parkingSpots { id }}'))).toBe('UNAUTHENTICATED');
  expect(codeOf(await run('{activeReservations { id }}', {}, student))).toBe('FORBIDDEN');
  expect((await run('{activeReservations { id }}', {}, guard)).data.activeReservations).toBeDefined();
});

test('las zonas y sus cajones se guardan y solo los administra una cuenta autorizada', async () => {
  const create = 'mutation { createParkingZone(name:"Norte"){id zones} }';
  expect(codeOf(await run(create, {}, student))).toBe('FORBIDDEN');
  const {id} = (await run(create, {}, admin)).data.createParkingZone;
  const add = 'mutation($id: ID!){createParkingSpot(lotId:$id,zone:"Norte",spotNumber:"N-01",type:"STANDARD"){id}}';
  const spot = (await run(add, {id}, admin)).data.createParkingSpot;
  expect(codeOf(await run(add, {id}, admin))).toBe('SPOT_EXISTS');
  const rename = 'mutation($id:ID!){renameParkingZone(lotId:$id,zone:"Norte",name:"Entrada norte"){zones}}';
  expect((await run(rename,{id},admin)).data.renameParkingZone.zones).toEqual(['Entrada norte']);
  expect((await mongoose.models.ParkingSpot.findById(spot.id)).zone).toBe('Entrada norte');
  const totals = JSON.parse((await run('{parkingStatistics}')).data.parkingStatistics);
  expect(totals.studentAvailable).toBeGreaterThan(0);
});

test('incidencias de vigilancia visibles en la bitácora', async () => {
  const save = 'mutation {reportIncident(message:"Mantenimiento de señalización")}';
  expect(codeOf(await run(save, {}, student))).toBe('FORBIDDEN');
  expect((await run(save, {}, guard)).data.reportIncident).toBe(true);
  const log = await run('{accessLogs {action reason}}', {}, admin);
  expect(log.data.accessLogs.some(row => row.action === 'INCIDENT' && row.reason === 'Mantenimiento de señalización')).toBe(true);
});

test('el reporte sin movimiento avisa solo al alumno del QR y registra quién lo envió una sola vez', async () => {
  const other = (await signup('otro-alumno')).data.register.token;
  const spot = await place('R-01');
  const { id } = (await reserve(spot)).data.createReservation;
  const old = await issue(id);
  const qr = await issue(id);
  expect(codeOf(await readPass(old, 'REPORT'))).toBe('INVALID_QR');
  expect(codeOf(await readPass(qr, 'REPORT', student))).toBe('FORBIDDEN');
  const scan = (await readPass(qr, 'REPORT')).data.scanParkingPass;
  expect(scan).toMatchObject({ name: 'Prueba Local', zone: 'A', spotNumber: 'R-01' });
  const message = 'Por favor, revisa las luces de tu vehículo.';
  expect(codeOf(await reportPass(scan.receipt, message, student))).toBe('FORBIDDEN');
  expect(codeOf(await reportPass(scan.receipt, message, admin))).toBe('INVALID_SCAN');
  expect(codeOf(await reportPass(scan.receipt + 'x', message))).toBe('INVALID_SCAN');
  expect(codeOf(await reportPass(scan.receipt, '   '))).toBe('BAD_USER_INPUT');
  expect((await reportPass(scan.receipt, message)).data.reportScannedIncident).toBe(true);
  expect((await reportPass(scan.receipt, message)).data.reportScannedIncident).toBe(true);
  expect(codeOf(await reportPass(scan.receipt, 'Otro mensaje'))).toBe('INVALID_SCAN');
  const messages = async session => (await run('{myNotifications {message type isRead}}', {}, session))
    .data.myNotifications.filter(item => item.message.includes(message));
  expect(await messages(student)).toEqual([{message:'A · Cajón R-01 — ' + message, type:'INCIDENT', isRead:false}]);
  for (const account of [other, guard, admin]) expect(await messages(account)).toEqual([]);
  const logs = (await run('{accessLogs {action reason userId{username} reportedBy{username} spotId{spotNumber}}}', {}, admin)).data.accessLogs;
  expect(logs.filter(row => row.reason === message)).toEqual([{
    action:'INCIDENT', reason:message, userId:{username:'STUDENT'}, reportedBy:{username:'GUARD'}, spotId:{spotNumber:'R-01'},
  }]);
  expect((await mongoose.models.Reservation.findById(id)).status).toBe('ACTIVE');
  expect((await mongoose.models.ParkingSpot.findById(spot.id)).status).toBe('RESERVED');
  await cancel(id);
  expect(codeOf(await readPass(qr, 'REPORT'))).toBe('INVALID_QR');
});

test('entrada y salida dejan un destinatario verificado incluso cuando ya se liberó el cajón', async () => {
  const spot = await place('R-02');
  const { id } = (await reserve(spot)).data.createReservation;
  const qr = await issue(id);
  for (const action of ['ENTRY', 'EXIT']) {
    const recipient = (await readPass(qr, action, admin)).data.scanParkingPass;
    expect((await reportPass(recipient.receipt, 'Reporte de ' + action, admin)).data.reportScannedIncident).toBe(true);
  }
  expect((await mongoose.models.ParkingSpot.findById(spot.id)).status).toBe('AVAILABLE');
  expect(await mongoose.models.AccessLog.countDocuments({reservationId:id, action:'INCIDENT'})).toBe(2);
  expect(codeOf(await readPass(qr, 'REPORT'))).toBe('INVALID_QR');
});

test('solo administración cambia el acceso de otra cuenta, sin modificar el suyo', async () => {
  await signup('personal');
  const target = await mongoose.models.User.findOne({email:address('personal')});
  const change = 'mutation($id:ID!){updateUserRole(userId:$id,role:"GUARD")}';
  expect(codeOf(await run(change,{id:target.id},student))).toBe('FORBIDDEN');
  expect((await run(change,{id:target.id},admin)).data.updateUserRole).toBe(true);
  const adminId = (await mongoose.models.User.findOne({role:'ADMIN'})).id;
  expect(codeOf(await run(change,{id:adminId},admin))).toBe('FORBIDDEN');
  const toggle = 'mutation($id:ID!,$active:Boolean!){setUserActive(userId:$id, active:$active)}';
  await run(toggle,{id:target.id,active:false},admin);
  expect(codeOf(await login('personal'))).toBe('UNAUTHENTICATED');
  await run(toggle,{id:target.id,active:true},admin);
  expect((await login('personal')).data.login.token).toBeTruthy();
});

test('una cuenta no se puede desactivar con una reserva activa', async () => {
  const user = await mongoose.models.User.findOne({ role: 'STUDENT' });
  const spot = await place('A-98');
  const reservation = (await reserve(spot)).data.createReservation;
  expect(codeOf(await run('mutation {deactivateUser}', {}, student))).toBe('ACCOUNT_BUSY');
  expect((await mongoose.models.User.findById(user._id)).isActive).toBe(true);
  await cancel(reservation.id);
});

test('el administrador no puede dejar al sistema sin una cuenta administradora activa', async () => {
  expect(codeOf(await run('mutation {deactivateUser}', {}, admin))).toBe('FORBIDDEN');
  expect(await mongoose.models.User.countDocuments({ role: 'ADMIN', isActive: true })).toBeGreaterThan(0);
});

test('el registro no depende de correo saliente', async () => {
  const result = await signup('sin-correo');
  expect(result.errors).toBeUndefined();
  expect(result.data.register.token).toBeTruthy();
  expect((await login('sin-correo')).data.login.token).toBeTruthy();
});

test('Google exige identidad institucional y reemplaza el acceso manual', async () => {
  const { config } = await import('../src/config/env.js');
  const clientId = '123-test.apps.googleusercontent.com';
  const signIn = () => run('mutation($credential:String!){loginWithGoogle(credential:$credential){token user{id role email}}}', { credential: 'solo-pruebas' });
  const account = { email: address('google'), sub: 'google-1', hd: domain, email_verified: true };
  const verify = jest.spyOn(OAuth2Client.prototype, 'verifyIdToken');
  const useClaims = claims => verify.mockResolvedValue({ getPayload: () => claims });
  try {
    expect(codeOf(await signIn())).toBe('GOOGLE_UNAVAILABLE');
    config.googleClientId = clientId;
    expect((await run('{googleClientId}')).data.googleClientId).toBe(clientId);
    expect(codeOf(await login('ADMIN'))).toBe('GOOGLE_REQUIRED');
    expect(codeOf(await signup('manual'))).toBe('GOOGLE_REQUIRED');
    expect(codeOf(await run('{me{id}}', {}, student))).toBe('UNAUTHENTICATED');
    verify.mockRejectedValue(new Error('invalid'));
    expect(codeOf(await signIn())).toBe('GOOGLE_INVALID');
    expect(verify).toHaveBeenCalledWith({ idToken: 'solo-pruebas', audience: clientId });
    for (const invalid of [{hd: undefined}, {hd:'otro.edu.mx'}, {email_verified:false}, {email:'externo@gmail.com'}]) {
      useClaims({ ...account, ...invalid });
      expect(codeOf(await signIn())).toBe('EMAIL_NOT_ALLOWED');
    }
    useClaims(account);
    const first = (await signIn()).data.loginWithGoogle;
    expect(first.user.role).toBe('STUDENT');
    expect((await run('{me{id}}', {}, first.token)).data.me.id).toBe(first.user.id);
    expect((await signIn()).data.loginWithGoogle.user.id).toBe(first.user.id);
    const notices = await run('{myNotifications {type message isRead createdAt}}', {}, first.token);
    expect(notices.data.myNotifications).toEqual([expect.objectContaining({ type: 'WELCOME', isRead: false })]);
    expect(codeOf(await run('{users{id}}', {}, first.token))).toBe('FORBIDDEN');
    // La misma identidad de Google debe conservar el rol actual de la base.
    await mongoose.models.User.updateOne({ _id: first.user.id }, { role: 'ADMIN' });
    expect((await run('{me{role}}', {}, first.token)).data.me.role).toBe('ADMIN');
    const promoted = (await signIn()).data.loginWithGoogle;
    expect(promoted.user).toMatchObject({ id: first.user.id, role: 'ADMIN' });
    expect((await run('{users{id}}', {}, promoted.token)).errors).toBeUndefined();
    await mongoose.models.User.updateOne({ _id: first.user.id }, { role: 'STUDENT' });
    expect(codeOf(await run('{users{id}}', {}, promoted.token))).toBe('FORBIDDEN');
    useClaims({ ...account, sub:'otro' });
    expect(codeOf(await signIn())).toBe('GOOGLE_CONFLICT');
    useClaims({ ...account, sub:'google-admin', email:address('ADMIN').toLowerCase() });
    const previous = await mongoose.models.User.findOne({role:'ADMIN'});
    expect((await signIn()).data.loginWithGoogle.user).toMatchObject({id:previous.id, role:'ADMIN'});
    await mongoose.models.User.updateOne({ _id: first.user.id }, { isActive:false });
    useClaims(account);
    expect(codeOf(await signIn())).toBe('USER_DEACTIVATED');
  } finally {
    verify.mockRestore();
    config.googleClientId = null;
  }
});
