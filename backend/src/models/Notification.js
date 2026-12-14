import mongoose from 'mongoose';
const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true },
  type: {
    type: String, required: true, default: 'GENERAL',
    enum: ['GENERAL', 'WELCOME', 'RESERVATION_CONFIRMED', 'RESERVATION_CANCELLED', 'EXPIRING_SOON', 'EXPIRED', 'ENTRY_REGISTERED', 'EXIT_REGISTERED', 'INCIDENT'],
  },
  isRead: { type: Boolean, default: false }
}, { timestamps: true });
export default mongoose.model('Notification', notificationSchema);
