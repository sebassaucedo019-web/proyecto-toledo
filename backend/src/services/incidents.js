import { createHmac } from 'node:crypto';
import { GraphQLError } from 'graphql';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { config } from '../config/env.js';
import AccessLog from '../models/AccessLog.js';
import Notification from '../models/Notification.js';
import ParkingSpot from '../models/ParkingSpot.js';
import User from '../models/User.js';
import { notificationChanged } from './parkingEvents.js';

// Una lectura permite reportar durante unos minutos, incluso si registró la salida.
// La firma es distinta de la que permite iniciar sesión.
const key = createHmac('sha256', config.jwtSecret).update('parksmart:incident:v1').digest();
const invalidScan = () => new GraphQLError('Vuelve a escanear el pase del alumno.', {
  extensions: { code: 'INVALID_SCAN' },
});

export async function incidentRecipient(actor, booking) {
  const [owner, spot] = await Promise.all([
    User.findById(booking.userId).select('name lastName'),
    ParkingSpot.findById(booking.spotId).select('zone spotNumber'),
  ]);
  if (!owner || !spot) throw invalidScan();
  const receipt = jwt.sign({
    userId: owner.id, reservationId: booking.id, spotId: spot.id,
    qrId: booking.currentQrId, zone: spot.zone, spotNumber: spot.spotNumber,
  }, key, {
    subject: actor.id, expiresIn: '10m', jwtid: new mongoose.Types.ObjectId().toString(),
  });
  return { name: owner.name + ' ' + owner.lastName, zone: spot.zone, spotNumber: spot.spotNumber, receipt };
}

export async function notifyIncident(actor, receipt, reason) {
  let scan;
  try {
    scan = jwt.verify(receipt, key, { algorithms: ['HS256'], subject: actor.id });
  } catch {
    throw invalidScan();
  }
  const { jti: id, userId, reservationId, spotId, qrId, zone, spotNumber } = scan;
  // La misma lectura identifica ambos documentos. Al reintentar por un corte de red
  // se completa el envío pendiente sin duplicar el reporte ni marcarlo como no leído.
  const log = await AccessLog.findOneAndUpdate({ _id: id }, {
    $setOnInsert: { userId, reportedBy: actor.id, reservationId, spotId, qrId, action: 'INCIDENT', reason },
  }, { upsert: true, returnDocument: 'after', runValidators: true });
  if (log.reason !== reason || String(log.userId) !== userId || String(log.reportedBy) !== actor.id) {
    throw invalidScan();
  }
  await Notification.updateOne({ _id: id, userId }, {
    $setOnInsert: { type: 'INCIDENT', message: zone + ' · Cajón ' + spotNumber + ' — ' + reason },
  }, { upsert: true, runValidators: true });
  notificationChanged(userId);
  return true;
}
