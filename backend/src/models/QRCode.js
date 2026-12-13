import mongoose from 'mongoose';
const qrSchema = new mongoose.Schema({
  reservationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reservation', required: true },
  hash: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  isValidated: { type: Boolean, default: false }
});
export default mongoose.model('QRCode', qrSchema);