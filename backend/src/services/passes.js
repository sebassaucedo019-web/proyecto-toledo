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

const error = (code, message) => new GraphQLError(message, { extensions: { code } });
const invalid = () => error('INVALID_QR', 'El pase no está vigente.');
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
  if (booking?.status !== 'CHECKED_IN' || !booking.exitQrHash || !booking.currentQrId) return null;
  const secret = passSecret(booking.id, booking.currentQrId);
  return fingerprint(secret) === booking.exitQrHash ? booking.id + '|' + secret : null;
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

export async function validateAccessQr(_, { qrCode }, context) {
  checkRole(await checkAuth(context), ['GUARD', 'ADMIN']);
  if (!qrFormat.test(qrCode)) throw invalid();
  const [reservationId, secret] = qrCode.split('|');
  const booking = await Reservation.findById(reservationId);
  if (!booking?.currentQrId) throw invalid();
  const qr = await QRCode.findOne({ _id: booking.currentQrId, reservationId });
  if (!qr || !(await bcrypt.compare(secret, qr.hash))) throw invalid();
  if (qr.isValidated || booking.status === 'CHECKED_IN') {
    throw error('QR_ALREADY_USED', 'El pase ya fue utilizado.');
  }
  if (booking.endTime <= new Date()) throw expired();
  if (qr.expiresAt <= new Date()) throw error('QR_EXPIRED', 'El pase venció.');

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
    message: 'Entrada registrada exitosamente.',
    type: 'ENTRY_REGISTERED',
  });
  parkingChanged(booking.userId);
  return true;
}

// La salida requiere una acción explícita. Reintentar una entrada nunca libera un cajón.
export async function validateExitQr(_, { qrCode }, context) {
  checkRole(await checkAuth(context), ['GUARD', 'ADMIN']);
  if (!qrFormat.test(qrCode)) throw invalid();
  const [reservationId, secret] = qrCode.split('|');
  return finishStay({ _id: reservationId, exitQrHash: fingerprint(secret) });
}

export async function registerExit(_, { reservationId }, context) {
  checkRole(await checkAuth(context), ['GUARD', 'ADMIN']);
  return finishStay({ _id: reservationId });
}

async function finishStay(filter) {
  const booking = await Reservation.findOneAndUpdate(
    { ...filter, status: 'CHECKED_IN' },
    { status: 'COMPLETED', $unset: { exitQrHash: 1 } },
    { returnDocument: 'before' },
  ).select('+exitQrHash');
  if (!booking) {
    if (filter.exitQrHash) throw error('INVALID_EXIT_QR', 'El pase no tiene una entrada pendiente de salida.');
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
    ...(filter.exitQrHash && { qrId: booking.currentQrId }),
  });
  await saveNotification({
    userId: booking.userId,
    message: 'Salida registrada. ¡Gracias por usar ParkSmart!',
    type: 'EXIT_REGISTERED',
  });
  parkingChanged(booking.userId);
  return true;
}
