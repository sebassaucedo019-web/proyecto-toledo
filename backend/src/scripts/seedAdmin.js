import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import { config } from '../config/env.js';

dotenv.config();

const seedAdmin = async () => {
  try {
    if (!config.admin.username || !config.admin.email || !config.admin.password) {
      throw new Error('Configura ADMIN_USERNAME, ADMIN_EMAIL y ADMIN_PASSWORD en backend/.env.');
    }
    await mongoose.connect(config.mongoUri);
    const existingAdmin = await User.findOne({ email: config.admin.email });
    if (existingAdmin) {
      if (existingAdmin.role !== 'ADMIN') throw new Error('El correo ya está asignado a una cuenta que no es administradora.');
      console.log('El administrador ya existe.');
      return;
    }

    await User.create({
      name: 'Administrador',
      lastName: 'Sistema',
      username: config.admin.username,
      email: config.admin.email,
      password: config.admin.password,
      role: 'ADMIN',
      isActive: true,
    });
    console.log('Administrador creado y listo para iniciar sesión.');
  } catch (error) {
    console.error('Error al crear administrador:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};
seedAdmin();