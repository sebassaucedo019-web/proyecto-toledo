import mongoose from 'mongoose';
const spotSchema = new mongoose.Schema({
  lotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingLot', required: true },
  spotNumber: { type: String, required: true },
  zone: { type: String, required: true },
  type: { type: String, enum: ['STANDARD', 'DISABLED', 'STAFF'], default: 'STANDARD' },
  status: { type: String, enum: ['AVAILABLE', 'RESERVED', 'OCCUPIED', 'MAINTENANCE', 'DISABLED'], default: 'AVAILABLE' }
}, { timestamps: true });
spotSchema.index(
  { lotId: 1, zone: 1, spotNumber: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 }, name: 'cajon_unico_por_zona' },
);
export default mongoose.model('ParkingSpot', spotSchema);
