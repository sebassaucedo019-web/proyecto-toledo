import mongoose from 'mongoose';

const campusLocationSchema = new mongoose.Schema({
  code: { type: String, required: true, trim: true, uppercase: true, maxlength: 20 },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  lotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingLot', required: true },
  zone: { type: String, required: true, trim: true, maxlength: 45 },
}, { timestamps: true });

campusLocationSchema.index({ code: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export default mongoose.model('CampusLocation', campusLocationSchema);
