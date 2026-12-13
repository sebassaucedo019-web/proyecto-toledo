import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from '../config/env.js';

const scheduleEntrySchema = new mongoose.Schema({
  subject: { type: String, required: true, trim: true, maxlength: 80 },
  roomCode: { type: String, required: true, trim: true, uppercase: true, maxlength: 20 },
  dayOfWeek: { type: Number, required: true, min: 0, max: 5 },
  startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  endTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
});

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  lastName: { type: String, required: true },
  username: { type: String, required: true, unique: true },
  email: {
    trim: true,
    lowercase: true,
    type: String,
    required: true,
    unique: true,
    validate: {
      validator: function(v) {
        return v.endsWith(`@${config.institutionalDomain}`);
      },
      message: props => `El correo debe ser del dominio institucional (@${config.institutionalDomain})`
    }
  },
  googleSubject: { type: String, unique: true, sparse: true },
  password: { type: String, required() { return !this.googleSubject; } },
  role: { type: String, enum: ['STUDENT', 'GUARD', 'ADMIN'], default: 'STUDENT' },
  controlNumber: { type: String, sparse: true },
  phone: { type: String },
  scheduleTerm: { type: String, trim: true, maxlength: 12, default: '' },
  scheduleGroup: { type: String, trim: true, uppercase: true, maxlength: 12, default: '' },
  schedule: { type: [scheduleEntrySchema], default: [] },
  isActive: { type: Boolean, default: true },
  loginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date }
}, { timestamps: true });

userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  if (this.googleSubject || !this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model('User', userSchema);
