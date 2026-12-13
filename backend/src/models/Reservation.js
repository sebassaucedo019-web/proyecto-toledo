import mongoose from 'mongoose';
const reservationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
  spotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingSpot', required: true },
  status: { type: String, enum: ['ACTIVE', 'CHECKED_IN', 'COMPLETED', 'CANCELLED', 'EXPIRED'], default: 'ACTIVE' },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true }
}, { timestamps: true });
export default mongoose.model('Reservation', reservationSchema);