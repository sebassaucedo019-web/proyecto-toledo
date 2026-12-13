import mongoose from 'mongoose';
const logSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  spotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingSpot' },
  qrId: { type: mongoose.Schema.Types.ObjectId, ref: 'QRCode' },
  action: { type: String, enum: ['ENTRY', 'EXIT'], required: true },
  timestamp: { type: Date, default: Date.now }
});
export default mongoose.model('AccessLog', logSchema);