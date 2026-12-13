import mongoose from 'mongoose';
const spotSchema = new mongoose.Schema({
  lotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingLot', required: true },
  spotNumber: { type: String, required: true },
  zone: { type: String, required: true },
  type: { type: String, enum: ['STANDARD', 'DISABLED', 'STAFF'], default: 'STANDARD' },
  status: { type: String, enum: ['AVAILABLE', 'RESERVED', 'OCCUPIED', 'MAINTENANCE', 'DISABLED'], default: 'AVAILABLE' }
}, { timestamps: true });
export default mongoose.model('ParkingSpot', spotSchema);