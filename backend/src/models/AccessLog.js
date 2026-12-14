import mongoose from 'mongoose';
const logSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reservationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reservation' },
  spotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingSpot' },
  qrId: { type: mongoose.Schema.Types.ObjectId, ref: 'QRCode' },
  reason: { type: String, maxlength: 500 },
  action: { type: String, enum: ['ENTRY', 'EXIT', 'INCIDENT'], required: true },
  timestamp: { type: Date, default: Date.now }
});
export default mongoose.model('AccessLog', logSchema);
