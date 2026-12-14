import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { GraphQLError } from 'graphql';
import { config } from '../config/env.js';
import { checkAuth, checkRole } from '../utils/auth.js';
import QRCode from '../models/QRCode.js';
import Reservation from '../models/Reservation.js';
import ParkingSpot from '../models/ParkingSpot.js';
import { saveAccessLog, saveNotification } from './activity.js';
import { parkingChanged } from './parkingEvents.js';
import { incidentRecipient } from './incidents.js';

const error = (code, message) => new GraphQLError(message, { extensions: { code } });
const invalid = () => error('INVALID_QR', 'El pase no está vigente.');
const invalidExit = () => error('INVALID_EXIT_QR', 'El pase no tiene una entrada pendiente de salida.');
const expired = () => error('RESERVATION_EXPIRED', 'La reserva venció.');
const qrFormat = /^[a-f0-9]{24}\|[a-f0-9]{32}$/i;
const fingerprint = secret => crypto.createHash('sha256').update(secret).digest('hex');

// Una renovación tiene otro id. Solo el servidor puede reconstruir el mismo pase
// para su titular si abre otra vez la página después de entrar.
function passSecret(reservationId, qrId) {
  return crypto.createHmac('sha256', config.jwtSecret)
    .update('parksmart:pass:v1:' + reservationId + ':' + qrId).digest('hex').slice(0, 32);
}

export function exitPass(booking) {
  if (booking?.status !== 'CHECKED_IN') return null;
  // Las estancias anteriores a la salida por QR pueden no tener un QR asociado.
  // La firma queda ligada a esta reserva y se puede recuperar sin cambiarla.
  return booking.id + '|' + passSecret(booking.id, booking.currentQrId ?? 'exit-only');
}

export async function generateAccessQr(_, { reservationId }, context) {
  const user = await checkAuth(context);
  const filter = { _id: reservationId, userId: user.id, status: 'ACTIVE' };
  const booking = await Reservation.findOne(filter);
  if (!booking) throw error('NOT_FOUND', 'No hay reserva activa.');
  if (booking.endTime <= new Date()) throw expired();

  const qrId = crypto.randomBytes(12).toString('hex');
  const secret = passSecret(booking.id, qrId);
  const hash = await bcrypt.hash(secret, 10);
  const expiresAt = new Date(Math.min(booking.endTime.getTime(), Date.now() + config.qrTtlMinutes * 60000));
  const qr = await QRCode.create({ _id: qrId, reservationId, hash, expiresAt });
  // La referencia de la reserva es la única fuente del QR vigente, incluso antes de la limpieza TTL.
  const previous = await Reservation.findOneAndUpdate(
    { ...filter, endTime: { $gt: new Date() } },
    { currentQrId: qr._id },
    { returnDocument: 'before' },
  );
  if (!previous) throw invalid();
  if (previous.currentQrId) {
    await QRCode.updateOne({ _id: previous.currentQrId }, { expiresAt: new Date(), isValidated: true });
  }
  return { qrData: booking.id + '|' + secret, expiresAt };
}

// El mismo control protege la lectura para reportes y las operaciones de acceso.
async function scan(qrCode, action, context, withRecipient) {
  const actor = await checkAuth(context);
  checkRole(actor, ['GUARD', 'ADMIN']);
  if (!qrFormat.test(qrCode)) throw invalid();
  const [reservationId, secret] = qrCode.split('|');
  const booking = await Reservation.findById(reservationId).select('+exitQrHash');
  if (action === 'EXIT' || (action === 'REPORT' && booking?.status === 'CHECKED_IN')) {
    if (booking?.status !== 'CHECKED_IN') throw invalidExit();
    const displayed = crypto.timingSafeEqual(Buffer.from(qrCode), Buffer.from(exitPass(booking)));
    if (!displayed && fingerprint(secret) !== booking.exitQrHash) throw invalidExit();
    const recipient = withRecipient ? await incidentRecipient(actor, booking) : true;
    if (action === 'EXIT') {
      await finishStay({
        _id: booking._id, currentQrId: booking.currentQrId ?? null, exitQrHash: booking.exitQrHash ?? null,
      }, true);
    }
    return recipient;
  }
  if (!booking?.currentQrId || !['ACTIVE', 'CHECKED_IN'].includes(booking.status)) throw invalid();
  const qr = await QRCode.findOne({ _id: booking.currentQrId, reservationId });
  if (!qr || !(await bcrypt.compare(secret, qr.hash))) throw invalid();
  if (qr.isValidated || booking.status === 'CHECKED_IN') {
    throw error('QR_ALREADY_USED', 'El pase ya fue utilizado.');
  }
  if (booking.endTime <= new Date()) throw expired();
  if (qr.expiresAt <= new Date()) throw error('QR_EXPIRED', 'El pase venció.');
  const recipient = withRecipient ? await incidentRecipient(actor, booking) : true;
  if (action === 'ENTRY') await enter(booking, qr, secret);
  return recipient;
}

export function scanParkingPass(_, { qrCode, action }, context) {
  return scan(qrCode, action, context, true);
}

export function validateAccessQr(_, { qrCode }, context) {
  return scan(qrCode, 'ENTRY', context, false);
}

async function enter(booking, qr, secret) {
  // La entrada compite con otra lectura, una renovación, una cancelación y la caducidad.
  const entered = await Reservation.findOneAndUpdate(
    {
      _id: booking.id,
      currentQrId: qr._id,
      status: 'ACTIVE',
      endTime: { $gt: new Date() },
    },
    { status: 'CHECKED_IN', exitQrHash: fingerprint(secret) },
  );
  if (!entered) throw invalid();
  let qrClaimed = false;
  try {
    const claimedQr = await QRCode.updateOne(
      { _id: qr._id, isValidated: false, expiresAt: { $gt: new Date() } }, { isValidated: true }
    );
    if (!claimedQr.matchedCount) throw error('QR_ALREADY_USED', 'El pase ya fue utilizado.');
    qrClaimed = true;
    const occupied = await ParkingSpot.updateOne(
      { _id: booking.spotId, status: 'RESERVED' },
      { status: 'OCCUPIED' },
    );
    if (!occupied.matchedCount) throw error('SPOT_UNAVAILABLE', 'No se pudo confirmar la entrada en el cajón.');
  } catch (cause) {
    if (qrClaimed) await QRCode.updateOne({ _id: qr._id }, { isValidated: false });
    await Reservation.updateOne(
      { _id: booking._id, status: 'CHECKED_IN', currentQrId: qr._id },
      { status: 'ACTIVE', $unset: { exitQrHash: 1 } },
    );
    throw cause;
  }
  await saveAccessLog({ userId: booking.userId, spotId: booking.spotId, qrId: qr._id, action: 'ENTRY' });
  await saveNotification({
    userId: booking.userId,
    message: '¡Ya estás dentro! Al salir, abre Mi pase QR y muéstralo al personal de acceso.',
    type: 'ENTRY_REGISTERED',
  });
  parkingChanged(booking.userId);
  return true;
}

// La salida requiere una acción explícita. Reintentar una entrada nunca libera un cajón.
export function validateExitQr(_, { qrCode }, context) {
  return scan(qrCode, 'EXIT', context, false);
}

export async function registerExit(_, { reservationId }, context) {
  checkRole(await checkAuth(context), ['GUARD', 'ADMIN']);
  return finishStay({ _id: reservationId });
}

async function finishStay(filter, viaQr = false) {
  const booking = await Reservation.findOneAndUpdate(
    { ...filter, status: 'CHECKED_IN' },
    { status: 'COMPLETED', $unset: { exitQrHash: 1 } },
    { returnDocument: 'before' },
  ).select('+exitQrHash');
  if (!booking) {
    if (viaQr) throw invalidExit();
    throw error('NOT_FOUND', 'No hay una entrada registrada para esta reservación.');
  }
  try {
    const released = await ParkingSpot.updateOne(
      { _id: booking.spotId, status: 'OCCUPIED' }, { status: 'AVAILABLE' }
    );
    if (!released.matchedCount) throw error('SPOT_UNAVAILABLE', 'No se pudo liberar el cajón.');
  } catch (cause) {
    await Reservation.updateOne({ _id: booking._id, status: 'COMPLETED' },
      { status: 'CHECKED_IN', exitQrHash: booking.exitQrHash });
    throw cause;
  }
  await saveAccessLog({
    userId: booking.userId, spotId: booking.spotId, action: 'EXIT',
    ...(viaQr && { qrId: booking.currentQrId }),
  });
  await saveNotification({
    userId: booking.userId,
    message: 'Tu cajón quedó libre. ¡Buen camino y nos vemos en el campus!',
    type: 'EXIT_REGISTERED',
  });
  parkingChanged(booking.userId);
  return true;
}
