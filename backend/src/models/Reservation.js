import mongoose from 'mongoose';
const reservationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
  spotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingSpot', required: true },
  currentQrId: { type: mongoose.Schema.Types.ObjectId, ref: 'QRCode' },
  status: { type: String, enum: ['ACTIVE', 'CHECKED_IN', 'COMPLETED', 'CANCELLED', 'EXPIRED'], default: 'ACTIVE' },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true }
}, { timestamps: true });
// La condición también cubre la estancia después de registrar la entrada.
reservationSchema.index({ userId: 1 }, {
  name: 'una_reserva_vigente_por_usuario',
  unique: true,
  partialFilterExpression: { status: { $in: ['ACTIVE', 'CHECKED_IN'] } }
});
export default mongoose.model('Reservation', reservationSchema);
