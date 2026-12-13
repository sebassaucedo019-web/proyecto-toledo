import Reservation from '../models/Reservation.js';
import ParkingSpot from '../models/ParkingSpot.js';
import Notification from '../models/Notification.js';

export async function expireReservations(now = new Date()) {
  let count = 0;
  // Solo quien cambió ACTIVE a EXPIRED puede liberar el espacio.
  while (true) {
    const reservation = await Reservation.findOneAndUpdate(
      { status: 'ACTIVE', endTime: { $lte: now } },
      { status: 'EXPIRED' },
    );
    if (!reservation) return count;
    await ParkingSpot.updateOne({ _id: reservation.spotId, status: 'RESERVED' }, { status: 'AVAILABLE' });
    await Notification.create({
      userId: reservation.userId,
      message: 'Tu reservación ha expirado y el espacio fue liberado.',
      type: 'EXPIRED',
    });
    count++;
  }
}
