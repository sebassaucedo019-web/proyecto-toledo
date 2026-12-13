import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from '../config/env.js';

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
  password: { type: String, required: true },
  role: { type: String, enum: ['STUDENT', 'GUARD', 'ADMIN'], default: 'STUDENT' },
  controlNumber: { type: String, sparse: true },
  phone: { type: String },
  isActive: { type: Boolean, default: true },
  emailVerified: { type: Boolean, default: false },
  verificationCode: { type: String, select: false },
  verificationSentAt: { type: Date },
  verificationCodeExpires: { type: Date },
  verificationAttempts: { type: Number, default: 0 },
  loginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date }
}, { timestamps: true });

userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model('User', userSchema);
