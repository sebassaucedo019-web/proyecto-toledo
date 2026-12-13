import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import { config } from '../config/env.js';

dotenv.config();

const seedAdmin = async () => {
  try {
    await mongoose.connect(config.mongoUri);
    const existingAdmin = await User.findOne({ email: config.admin.email });
    if (existingAdmin) {
      console.log('✅ El administrador ya existe.');
      process.exit(0);
    }

    await User.create({
      name: 'Administrador',
      lastName: 'Sistema',
      username: config.admin.username,
      email: config.admin.email,
      password: config.admin.password,
      role: 'ADMIN',
      isActive: true
    });
    console.log('✅ Administrador creado exitosamente.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error al crear administrador:', error);
    process.exit(1);
  }
};
seedAdmin();