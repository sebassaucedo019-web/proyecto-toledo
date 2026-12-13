import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';
import ParkingLot from '../models/ParkingLot.js';
import ParkingSpot from '../models/ParkingSpot.js';
import CampusLocation from '../models/CampusLocation.js';
import { config } from '../config/env.js';

const demoKey = 'cbtis122-campus-50-demo';

function makeSpots(lotId) {
  const zones = [
    { name: 'Norte', prefix: 'N', count: 18, accessible: 1, staff: 1 },
    { name: 'Central', prefix: 'C', count: 18, accessible: 1, staff: 1 },
    { name: 'Talleres', prefix: 'T', count: 14, accessible: 1, staff: 0 },
  ];
  return zones.flatMap(zone => Array.from({ length: zone.count }, (_, index) => ({
    lotId,
    zone: zone.name,
    spotNumber: `${zone.prefix}-${String(index + 1).padStart(2, '0')}`,
    type: index === 0 && zone.staff ? 'STAFF' : index === zone.count - 1 ? 'DISABLED' : 'STANDARD',
    status: 'AVAILABLE',
  })));
}

export async function seedDemoParking() {
  let lot = await ParkingLot.findOne({ demoKey });
  if (!lot) {
    lot = await ParkingLot.create({
      name: 'Estacionamiento CBTis 122 · Simulación',
      demoKey,
      zones: ['Norte', 'Central', 'Talleres'],
      totalSpots: 50,
      description: 'Distribución ficticia de 50 cajones en tres zonas, inspirada en el plano del plantel. No representa ubicaciones físicas confirmadas.',
    });
    await ParkingSpot.insertMany(makeSpots(lot._id), { ordered: true });
  }

  const locations = [
    { code: 'AULA-A', name: 'Edificio A · ejemplo', zone: 'Norte' },
    { code: 'AULA-B', name: 'Edificio B · ejemplo', zone: 'Central' },
    { code: 'TALLER-1', name: 'Talleres · ejemplo', zone: 'Talleres' },
  ];
  await Promise.all(locations.map(location => CampusLocation.findOneAndUpdate(
    { code: location.code },
    { ...location, lotId: lot._id },
    { upsert: true, setDefaultsOnInsert: true, runValidators: true },
  )));
  return { lot, spots: await ParkingSpot.countDocuments({ lotId: lot._id }), locations: locations.length };
}

async function main() {
  try {
    await mongoose.connect(config.mongoUri);
    const result = await seedDemoParking();
    console.log(`Estacionamiento de simulación listo: ${result.spots} cajones en ${result.lot.zones.join(', ')}.`);
  } catch (error) {
    console.error('No se pudo preparar el estacionamiento de simulación:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
