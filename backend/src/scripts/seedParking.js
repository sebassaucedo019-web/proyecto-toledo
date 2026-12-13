import mongoose from 'mongoose';
import dotenv from 'dotenv';
import ParkingLot from '../models/ParkingLot.js';
import ParkingSpot from '../models/ParkingSpot.js';
import { config } from '../config/env.js';

dotenv.config();

const seedParking = async () => {
  try {
    await mongoose.connect(config.mongoUri);
    
    // Limpiar datos anteriores
    await ParkingSpot.deleteMany({});
    await ParkingLot.deleteMany({});

    // 1. Crear el estacionamiento principal
    const lot = await ParkingLot.create({
      name: 'Estacionamiento Principal CBTis 122',
      description: 'Estacionamiento escolar principal',
      totalSpots: 30,
      isActive: true
    });

    console.log(`✅ Estacionamiento creado: ${lot.name}`);

    // 2. Crear los espacios asociados a ese estacionamiento
    const spots = [];
    const zones = ['A', 'B', 'C'];
    
    zones.forEach(zone => {
      for (let i = 1; i <= 10; i++) {
        spots.push({
          lotId: lot._id,  // ← Aquí va el ID del estacionamiento
          spotNumber: `${zone}-${i.toString().padStart(2, '0')}`,
          zone: `Zona ${zone}`,
          type: i === 1 ? 'DISABLED' : 'STANDARD',
          status: 'AVAILABLE'
        });
      }
    });

    await ParkingSpot.insertMany(spots);
    console.log(`✅ ${spots.length} espacios de estacionamiento de demostración creados.`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error al cargar espacios:', error);
    process.exit(1);
  }
};

seedParking();