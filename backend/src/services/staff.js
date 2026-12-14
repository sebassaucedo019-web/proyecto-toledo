import { GraphQLError } from 'graphql';
import { checkAuth, checkRole } from '../utils/auth.js';
import User from '../models/User.js';
import ParkingLot from '../models/ParkingLot.js';
import ParkingSpot from '../models/ParkingSpot.js';
import Reservation from '../models/Reservation.js';
import AccessLog from '../models/AccessLog.js';
import CampusLocation from '../models/CampusLocation.js';
import { notifyIncident } from './incidents.js';

const fail = (code = 'BAD_USER_INPUT') => {
  throw new GraphQLError('No se pudo realizar la operación.', { extensions: { code } });
};
async function staff(context, roles = ['ADMIN']) {
  const account = await checkAuth(context);
  checkRole(account, roles);
  return account;
}
const current = { status: { $in: ['ACTIVE', 'CHECKED_IN'] } };
const clean = (value, length) => {
  const text = value.trim().replace(/\s+/g, ' ');
  if (!text || text.length > length) fail();
  return text;
};

async function changeAccount(context, userId, change) {
  const admin = await staff(context);
  if (admin.id === userId || change.role && !['STUDENT', 'GUARD'].includes(change.role)) fail('FORBIDDEN');
  if (await Reservation.exists({ userId, ...current })) fail('ACCOUNT_BUSY');
  const account = await User.findOneAndUpdate({
    _id: userId, role: { $in: ['STUDENT', 'GUARD'] },
    ...(change.role && { isActive: true })
  }, change, { runValidators: true });
  if (!account) fail('FORBIDDEN');
  return true;
}

async function saveZone(context, { name, lotId, zone }) {
  await staff(context);
  const label = clean(name, 45);
  if (!lotId) {
    return ParkingLot.create({ name: 'CBTis 122', zones: [label], totalSpots: 0 });
  }
  const lot = await ParkingLot.findOne({ _id: lotId, isActive: true });
  if (!lot) fail('NOT_FOUND');
  const used = await ParkingSpot.distinct('zone', { lotId });
  const zones = new Set([...lot.zones, ...used]);
  if (zone && !zones.has(zone)) fail('NOT_FOUND');
  if (zone === label) return lot;
  if ([...zones].some(z => z.toLowerCase() === label.toLowerCase() && z !== zone)) fail('ZONE_EXISTS');
  if (zone) {
    await ParkingSpot.updateMany({ lotId, zone }, { zone: label });
    await CampusLocation.updateMany({ lotId, zone }, { zone: label });
    zones.delete(zone);
  }
  zones.add(label);
  lot.zones = [...zones];
  return lot.save();
}

export const staffQueries = {
  campusLocations: async (_, __, context) => {
    await staff(context);
    return CampusLocation.find().populate('lotId').sort({ code: 1 });
  },
  activeReservations: async (_, __, context) => {
    await staff(context, ['ADMIN', 'GUARD']);
    return Reservation.find(current).sort({ startTime: 1 });
  }
};

export const staffMutations = {
  setUserActive: (_, { userId, active }, context) => changeAccount(context, userId, { isActive: active }),
  updateUserRole: (_, { userId, role }, context) => changeAccount(context, userId, { role }),
  reportIncident: async (_, { message }, context) => {
    const actor = await staff(context, ['GUARD', 'ADMIN']);
    await AccessLog.create({ userId: actor.id, action: 'INCIDENT', reason: clean(message, 500) });
    return true;
  },
  reportScannedIncident: async (_, { receipt, message }, context) => {
    const actor = await staff(context, ['GUARD', 'ADMIN']);
    return notifyIncident(actor, receipt, clean(message, 500));
  },
  createParkingZone: (_, args, context) => saveZone(context, args),
  renameParkingZone: (_, args, context) => saveZone(context, args),
  mapCampusLocation: async (_, { code, name, lotId, zone }, context) => {
    await staff(context);
    const normalizedCode = clean(code, 20).toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(normalizedCode)) fail();
    const normalizedName = clean(name, 80);
    const lot = await ParkingLot.findOne({ _id: lotId, isActive: true });
    if (!lot) fail('NOT_FOUND');
    const usedZones = await ParkingSpot.distinct('zone', { lotId });
    const zoneNames = new Set([...lot.zones, ...usedZones]);
    if (!zoneNames.has(zone)) fail('NOT_FOUND');
    return CampusLocation.findOneAndUpdate(
      { code: normalizedCode },
      { code: normalizedCode, name: normalizedName, lotId, zone },
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
    ).collation({ locale: 'en', strength: 2 }).populate('lotId');
  },
  createParkingSpot: async (_, args, context) => {
    await staff(context);
    const { lotId } = args;
    const zone = clean(args.zone, 45);
    const spotNumber = clean(args.spotNumber, 8).toUpperCase();
    if (!await ParkingLot.exists({ _id: lotId, isActive: true })) fail('NOT_FOUND');
    if (await ParkingSpot.findOne({ lotId, zone, spotNumber }).collation({ locale: 'en', strength: 2 }).lean()) fail('SPOT_EXISTS');
    let spot;
    try {
      spot = await ParkingSpot.create({ ...args, zone, spotNumber });
    } catch (error) {
      if (error.code === 11000) fail('SPOT_EXISTS');
      throw error;
    }
    try {
      await ParkingLot.updateOne({ _id: lotId }, { $addToSet: { zones: zone }, $inc: { totalSpots: 1 } });
    } catch (error) {
      await ParkingSpot.deleteOne({ _id: spot._id });
      throw error;
    }
    return spot;
  },
  updateParkingSpot: async (_, { id, status }, context) => {
    await staff(context);
    const allowed = ['AVAILABLE', 'DISABLED', 'MAINTENANCE'];
    if (!allowed.includes(status)) fail();
    const spot = await ParkingSpot.findOneAndUpdate(
      { _id: id, status: { $in: allowed } }, { status }, { returnDocument: 'after', runValidators: true }
    );
    if (!spot) fail('SPOT_UNAVAILABLE');
    return spot;
  }
};
