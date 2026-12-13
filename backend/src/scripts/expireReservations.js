import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { expireReservations } from '../services/expiration.js';

await connectDB();
try {
  console.log('Reservas vencidas liberadas', await expireReservations());
} finally {
  await mongoose.disconnect();
}
