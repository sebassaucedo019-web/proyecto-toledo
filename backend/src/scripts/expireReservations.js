import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Reservation from '../models/Reservation.js';
import ParkingSpot from '../models/ParkingSpot.js';
import Notification from '../models/Notification.js';
import { config } from '../config/env.js';

dotenv.config();

const expireReservations = async () => {
  try {
    await mongoose.connect(config.mongoUri);
    
    const now = new Date();
    
    const expiredReservations = await Reservation.find({
      status: 'ACTIVE',
      endTime: { $lt: now }
    });

    for (const reservation of expiredReservations) {
      reservation.status = 'EXPIRED';
      await reservation.save();
      
      await ParkingSpot.findByIdAndUpdate(reservation.spotId, { status: 'AVAILABLE' });
      
      await Notification.create({
        userId: reservation.userId,
        message: 'Tu reservación ha expirado y el espacio fue liberado.',
        type: 'EXPIRED'
      });
    }

    console.log(`✅ ${expiredReservations.length} reservaciones expiradas y espacios liberados.`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error al expirar reservaciones:', error);
    process.exit(1);
  }
};

expireReservations();