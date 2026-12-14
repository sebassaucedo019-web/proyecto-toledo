import Reservation from '../models/Reservation.js';
import ParkingSpot from '../models/ParkingSpot.js';
import { saveNotification } from './activity.js';
import { parkingChanged } from './parkingEvents.js';

export async function expireReservations(now = new Date()) {
  let count = 0;
  // Solo quien cambió ACTIVE a EXPIRED puede liberar el espacio.
  while (true) {
    const reservation = await Reservation.findOneAndUpdate(
      { status: 'ACTIVE', endTime: { $lte: now } },
      { status: 'EXPIRED' },
    );
    if (!reservation) return count;
    try {
      await ParkingSpot.updateOne({ _id: reservation.spotId, status: 'RESERVED' }, { status: 'AVAILABLE' });
    } catch (error) {
      await Reservation.updateOne({ _id: reservation._id, status: 'EXPIRED' }, { status: 'ACTIVE' });
      throw error;
    }
    await saveNotification({
      userId: reservation.userId,
      message: 'Tu reservación ha expirado y el espacio fue liberado.',
      type: 'EXPIRED',
    });
    parkingChanged(reservation.userId);
    count++;
  }
}
