import mongoose from 'mongoose';

const parkingLotSchema = new mongoose.Schema({
  name: { type: String, required: true },
  demoKey: { type: String, unique: true, sparse: true },
  zones: { type: [String], default: [] },
  description: { type: String },
  totalSpots: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model('ParkingLot', parkingLotSchema);
