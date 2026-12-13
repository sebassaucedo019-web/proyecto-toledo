import { afterAll, beforeAll, expect, jest, test } from '@jest/globals';
import { randomBytes } from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import { ApolloServer } from '@apollo/server';

jest.setTimeout(180000);
const inbox = new Map();
const deliver = jest.fn(async (email, code) => inbox.set(email, code));
jest.unstable_mockModule('../src/services/emailService.js', () => ({ sendVerificationEmail: deliver }));

let db, api, guard, student, lot;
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
    'mutation($user:String!,$email:String!,$password:String!){register(username:$user,email:$email,password:$password,name:"Prueba",lastName:"Local"){token user{id emailVerified}}}',
    { user: name, email: address(name), password },
  );
const verify = (name, code) =>
  run('mutation($email:String!,$code:String!){verifyEmail(email:$email,token:$code)}', {
    email: address(name),
    code,
  });
const resend = (name) =>
  run('mutation($email:String!){requestVerificationCode(email:$email)}', { email: address(name) });
const place = (number) =>
  mongoose.models.ParkingSpot.create({ lotId: lot.id, spotNumber: number, zone: 'A' });
const reserve = (spot) =>
  run('mutation($spot:ID!){createReservation(spotId:$spot){id}}', { spot: spot.id }, student);
const cancel = (id) => run('mutation($id:ID!){cancelReservation(reservationId:$id)}', { id }, student);
const issue = async (id) =>
  (await run('mutation($id:ID!){generateAccessQr(reservationId:$id){qrData expiresAt}}', { id }, student))
    .data.generateAccessQr;
const scan = (qr) => run('mutation($qr:String!){validateAccessQr(qrCode:$qr)}', { qr: qr.qrData }, guard);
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
    MAX_VERIFICATION_ATTEMPTS: '3',
    VERIFICATION_CODE_TTL_MINUTES: '15',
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
  for (const role of ['STUDENT', 'GUARD']) {
    await mongoose.models.User.create({
      name: 'Prueba',
      lastName: 'Local',
      role,
      username: role,
      email: address(role),
      password,
      emailVerified: true,
    });
  }
  guard = (await login('GUARD')).data.login.token;
  student = (await login('STUDENT')).data.login.token;
});

afterAll(async () => {
  await api?.stop();
  await mongoose.disconnect();
  await db?.stop();
});

test('registro sin sesión, verificación de un solo uso e inicio de sesión', async () => {
  const result = await signup('alumno');
  expect(result.data.register.token).toBeNull();
  expect(result.data.register.user.emailVerified).toBe(false);
  const code = inbox.get(address('alumno'));
  expect(code).toMatch(/^\d{6}$/);
  expect(codeOf(await login('alumno'))).toBe('EMAIL_NOT_VERIFIED');
  expect((await verify('alumno', code)).data.verifyEmail).toBe(true);
  expect((await verify('alumno', code)).errors).toBeDefined();
  expect((await login('alumno')).data.login.user.id).toBe(result.data.register.user.id);
});

test('límite de intentos, reenvío y expiración', async () => {
  await signup('prueba');
  const email = address('prueba');
  const original = inbox.get(email);
  expect(codeOf(await resend('prueba'))).toBe('TOO_MANY_REQUESTS');
  const other = original === '111111' ? '222222' : '111111';
  for (let i = 0; i < 3; i++) expect((await verify('prueba', other)).errors).toBeDefined();
  expect((await verify('prueba', original)).errors).toBeDefined();
  await mongoose.models.User.updateOne({ email }, { verificationSentAt: new Date(Date.now() - 65000) });
  expect((await resend('prueba')).data.requestVerificationCode).toBe(true);
  const next = inbox.get(email);
  expect(next).toMatch(/^\d{6}$/);
  await mongoose.models.User.updateOne({ email }, { verificationCodeExpires: new Date(Date.now() - 1000) });
  expect(codeOf(await verify('prueba', next))).toBe('VERIFICATION_EXPIRED');
});

test('un fallo de correo permite reintentar desde el inicio de sesión', async () => {
  deliver.mockRejectedValueOnce(new Error('Servicio no disponible'));
  expect(codeOf(await signup('recuperar'))).toBe('EMAIL_SEND_FAILED');
  expect(codeOf(await login('recuperar'))).toBe('EMAIL_NOT_VERIFIED');
  expect((await verify('recuperar', inbox.get(address('recuperar')))).data.verifyEmail).toBe(true);
});

test('dos confirmaciones simultáneas conservan una sola reserva y un solo lugar ocupado por la reserva', async () => {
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
