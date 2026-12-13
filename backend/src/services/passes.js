import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { GraphQLError } from 'graphql';
import { config } from '../config/env.js';
import { checkAuth, checkRole } from '../utils/auth.js';
import QRCode from '../models/QRCode.js';
import Reservation from '../models/Reservation.js';
import ParkingSpot from '../models/ParkingSpot.js';
import { saveAccessLog, saveNotification } from './activity.js';

const error = (code, message) => new GraphQLError(message, { extensions: { code } });
const invalid = () => error('INVALID_QR', 'El pase no está vigente.');
const expired = () => error('RESERVATION_EXPIRED', 'La reserva venció.');

export async function generateAccessQr(_, { reservationId }, context) {
  const user = await checkAuth(context);
  const filter = { _id: reservationId, userId: user.id, status: 'ACTIVE' };
  const booking = await Reservation.findOne(filter);
  if (!booking) throw error('NOT_FOUND', 'No hay reserva activa.');
  if (booking.endTime <= new Date()) throw expired();

  const secret = crypto.randomBytes(16).toString('hex');
  const hash = await bcrypt.hash(secret, 10);
  const expiresAt = new Date(Math.min(booking.endTime.getTime(), Date.now() + config.qrTtlMinutes * 60000));
  const qr = await QRCode.create({ reservationId, hash, expiresAt });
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
  return { qrData: reservationId + '|' + secret, expiresAt };
}

export async function validateAccessQr(_, { qrCode }, context) {
  checkRole(await checkAuth(context), ['GUARD', 'ADMIN']);
  if (!/^[a-f0-9]{24}\|[a-f0-9]{32}$/i.test(qrCode)) throw invalid();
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
    { status: 'CHECKED_IN' },
  );
  if (!entered) throw invalid();
  let qrClaimed = false;
  try {
    const claimedQr = await QRCode.updateOne({ _id: qr._id, isValidated: false }, { isValidated: true });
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
      { status: 'ACTIVE' },
    );
    throw cause;
  }
  await saveAccessLog({ userId: booking.userId, spotId: booking.spotId, qrId: qr._id, action: 'ENTRY' });
  await saveNotification({
    userId: booking.userId,
    message: 'Entrada registrada exitosamente.',
    type: 'ENTRY_REGISTERED',
  });
  return true;
}
