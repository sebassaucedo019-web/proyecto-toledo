import mongoose from 'mongoose';
const vehicleSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  brand: { type: String, required: true },
  model: { type: String, required: true },
  color: { type: String, required: true },
  plates: { type: String, required: true, uppercase: true },
  type: { type: String, enum: ['CAR', 'MOTORCYCLE', 'BICYCLE'], default: 'CAR' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });
export default mongoose.model('Vehicle', vehicleSchema);