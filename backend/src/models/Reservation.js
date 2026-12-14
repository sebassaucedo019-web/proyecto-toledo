import mongoose from 'mongoose';
const vehicleSnapshotSchema = new mongoose.Schema({
  brand: String,
  model: String,
  color: String,
  plates: String,
  type: String,
}, { _id: false });

const reservationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
  vehicleSnapshot: { type: vehicleSnapshotSchema },
  spotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingSpot', required: true },
  currentQrId: { type: mongoose.Schema.Types.ObjectId, ref: 'QRCode' },
  // El índice TTL elimina el QR de entrada, aunque el alumno siga en el campus.
  exitQrHash: { type: String, select: false },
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
