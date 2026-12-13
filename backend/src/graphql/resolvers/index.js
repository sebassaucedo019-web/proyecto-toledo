import { GraphQLError } from 'graphql';
import User from '../../models/User.js';
import Vehicle from '../../models/Vehicle.js';
import ParkingLot from '../../models/ParkingLot.js';
import ParkingSpot from '../../models/ParkingSpot.js';
import Reservation from '../../models/Reservation.js';
import AccessLog from '../../models/AccessLog.js';
import Notification from '../../models/Notification.js';
import CampusLocation from '../../models/CampusLocation.js';
import { saveNotification, saveAccessLog } from '../../services/activity.js';
import { generateToken, checkAuth, checkRole } from '../../utils/auth.js';
import { config } from '../../config/env.js';
import { generateAccessQr, validateAccessQr } from '../../services/passes.js';

import { staffQueries, staffMutations } from '../../services/staff.js';
import { loginWithGoogle, requireManualAccess } from '../../services/googleAuth.js';

export const resolvers = {
  Query: {
    ...staffQueries,
    googleClientId: () => config.googleClientId,
    mySchedule: async (_, __, context) => {
      const userAuth = await checkAuth(context);
      checkRole(userAuth, ['STUDENT']);
      const user = await User.findById(userAuth.id).select('scheduleTerm scheduleGroup schedule');
      return { term: user?.scheduleTerm || '', group: user?.scheduleGroup || '', classes: user?.schedule || [] };
    },
    parkingRecommendation: async (_, { roomCode }, context) => {
      const userAuth = await checkAuth(context);
      checkRole(userAuth, ['STUDENT']);
      const code = String(roomCode || '').trim().toUpperCase();
      const location = await CampusLocation.findOne({ code }).populate('lotId');
      if (!location || !location.lotId?.isActive) return null;
      const spot = await ParkingSpot.findOne({
        lotId: location.lotId._id,
        zone: location.zone,
        type: { $ne: 'STAFF' },
        status: 'AVAILABLE',
      }).sort({ spotNumber: 1 }).populate('lotId');
      return {
        roomCode: location.code,
        locationName: location.name,
        lotName: location.lotId.name,
        zone: location.zone,
        spot,
      };
    },
    me: async (_, __, context) => {
      const userAuth = await checkAuth(context);
      const user = await User.findById(userAuth.id).select('-password');
      if (!user || !user.isActive) throw new GraphQLError('Usuario no encontrado o desactivado', { extensions: { code: 'NOT_FOUND' } });
      return user;
    },
    users: async (_, __, context) => {
      const userAuth = await checkAuth(context);
      checkRole(userAuth, ['ADMIN']);
      return await User.find().select('-password');
    },
    myVehicles: async (_, __, context) => {
      const userAuth = await checkAuth(context);
      return await Vehicle.find({ userId: userAuth.id, isActive: true });
    },
    parkingLots: async (_, __, context) => {
      await checkAuth(context);
      return await ParkingLot.find({ isActive: true });
    },
    parkingSpots: async (_, { zone }, context) => {
      await checkAuth(context);
      const lotIds = await ParkingLot.find({ isActive: true }).distinct('_id');
      const query = { lotId: { $in: lotIds }, ...(zone && { zone }) };
      return await ParkingSpot.find(query).populate('lotId');
    },
    availableSpots: async (_, __, context) => {
      await checkAuth(context);
      const lotIds = await ParkingLot.find({ isActive: true }).distinct('_id');
      return await ParkingSpot.find({ lotId: { $in: lotIds }, type: { $ne: 'STAFF' }, status: 'AVAILABLE' }).populate('lotId');
    },
    myActiveReservation: async (_, __, context) => {
      const userAuth = await checkAuth(context);
      return await Reservation.findOne({ userId: userAuth.id, status: { $in: ['ACTIVE', 'CHECKED_IN'] } }).populate('spotId vehicleId');
    },
    myReservationHistory: async (_, __, context) => {
      const userAuth = await checkAuth(context);
      return await Reservation.find({ userId: userAuth.id, status: { $in: ['COMPLETED', 'CANCELLED', 'EXPIRED'] } }).sort({ createdAt: -1 });
    },
    myNotifications: async (_, __, context) => {
      const userAuth = await checkAuth(context);
      return await Notification.find({ userId: userAuth.id }).sort({ createdAt: -1 });
    },
    parkingStatistics: async () => {
      const lotIds = await ParkingLot.find({ isActive: true }).distinct('_id');
      const eligible = { lotId: { $in: lotIds }, type: { $ne: 'STAFF' } };
      const studentTotal = await ParkingSpot.countDocuments(eligible);
      const studentAvailable = await ParkingSpot.countDocuments({ ...eligible, status: 'AVAILABLE' });
      const total = await ParkingSpot.countDocuments({ lotId: { $in: lotIds } });
      const available = await ParkingSpot.countDocuments({ lotId: { $in: lotIds }, status: 'AVAILABLE' });
      const occupied = await ParkingSpot.countDocuments({ lotId: { $in: lotIds }, status: 'OCCUPIED' });
      return JSON.stringify({ studentTotal, studentAvailable, total, available, occupied, percentage: total ? ((occupied/total)*100).toFixed(2) : 0 });
    },
    accessLogs: async (_, __, context) => {
      const userAuth = await checkAuth(context);
      checkRole(userAuth, ['ADMIN', 'GUARD']);
      return await AccessLog.find()
        .populate('userId')
        .populate('spotId')
        .sort({ timestamp: -1 })
        .limit(50);
    }
  },

  Mutation: {
    ...staffMutations,
    loginWithGoogle: (_, { credential }) => loginWithGoogle(credential),
    updateMySchedule: async (_, { term, group, classes }, context) => {
      const userAuth = await checkAuth(context);
      checkRole(userAuth, ['STUDENT']);
      const normalizedTerm = String(term || '').trim();
      const normalizedGroup = String(group || '').trim().toUpperCase();
      if (!/^\d{4}-[12]$/.test(normalizedTerm) || !/^[A-Z0-9][A-Z0-9 -]{0,11}$/.test(normalizedGroup)) {
        throw new GraphQLError('Revisa el periodo y grupo escolar.', { extensions: { code: 'BAD_USER_INPUT' } });
      }
      if (!Array.isArray(classes) || classes.length > 60) {
        throw new GraphQLError('El horario debe tener hasta 60 clases.', { extensions: { code: 'BAD_USER_INPUT' } });
      }
      const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
      const normalizedClasses = classes.map(item => {
        const subject = String(item.subject || '').trim().replace(/\s+/g, ' ');
        const roomCode = String(item.roomCode || '').trim().toUpperCase().replace(/\s+/g, ' ');
        const startTime = String(item.startTime || '').trim();
        const endTime = String(item.endTime || '').trim();
        if (!subject || subject.length > 80 || !roomCode || roomCode.length > 20 ||
          !/^[A-Z0-9][A-Z0-9 ._/-]*$/.test(roomCode) || !Number.isInteger(item.dayOfWeek) ||
          item.dayOfWeek < 0 || item.dayOfWeek > 5 || !timePattern.test(startTime) ||
          !timePattern.test(endTime) || startTime >= endTime) {
          throw new GraphQLError('Revisa las materias, aulas, días y horas del horario.', { extensions: { code: 'BAD_USER_INPUT' } });
        }
        return { subject, roomCode, dayOfWeek: item.dayOfWeek, startTime, endTime };
      }).sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime));
      for (let index = 1; index < normalizedClasses.length; index++) {
        const previous = normalizedClasses[index - 1];
        const current = normalizedClasses[index];
        if (current.dayOfWeek === previous.dayOfWeek && current.startTime < previous.endTime) {
          throw new GraphQLError('Hay clases que se traslapan en el horario.', { extensions: { code: 'SCHEDULE_CONFLICT' } });
        }
      }
      const user = await User.findByIdAndUpdate(userAuth.id, {
        scheduleTerm: normalizedTerm,
        scheduleGroup: normalizedGroup,
        schedule: normalizedClasses,
      }, { returnDocument: 'after', runValidators: true }).select('scheduleTerm scheduleGroup schedule');
      return { term: user.scheduleTerm, group: user.scheduleGroup, classes: user.schedule };
    },
    register: async (_, args) => {
      requireManualAccess();
      args = { ...args, email: args.email.trim().toLowerCase() };
      if (!/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(args.email) || !args.email.endsWith('@' + config.institutionalDomain)) {
        throw new GraphQLError('Usa tu correo institucional.', { extensions: { code: 'EMAIL_NOT_ALLOWED' } });
      }

      const existingUser = await User.findOne({ $or: [{ email: args.email }, { username: args.username }] });
      if (existingUser) {
        throw new GraphQLError('El correo o usuario ya existe', { extensions: { code: 'EMAIL_ALREADY_EXISTS' } });
      }
      const user = await User.create(args);
      await saveNotification({
        userId: user._id,
        message: 'Bienvenido a ParkSmart Campus.',
        type: 'RESERVATION_CONFIRMED'
      });

      return { token: generateToken(user), user: { ...user.toObject(), password: undefined } };
    },
    login: async (_, { email, password }) => {
      requireManualAccess();
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail.endsWith('@' + config.institutionalDomain)) {
        throw new GraphQLError('Usa tu correo institucional.', { extensions: { code: 'EMAIL_NOT_ALLOWED' } });
      }
      const user = await User.findOne({ email: normalizedEmail });
      if (!user || !user.isActive) throw new GraphQLError('Credenciales inválidas o cuenta desactivada', { extensions: { code: 'UNAUTHENTICATED' } });

      const isMatch = await user.comparePassword(password);
      if (!isMatch) throw new GraphQLError('Credenciales inválidas', { extensions: { code: 'UNAUTHENTICATED' } });

      return { token: generateToken(user), user: { ...user.toObject(), password: undefined } };
    },
    updateMyProfile: async (_, args, context) => {
      const userAuth = await checkAuth(context);
      const user = await User.findByIdAndUpdate(userAuth.id, args, { returnDocument: 'after' }).select('-password');
      return user;
    },
    deactivateUser: async (_, __, context) => {
      const userAuth = await checkAuth(context);
      if (userAuth.role === 'ADMIN') {
        throw new GraphQLError('La cuenta administradora no se puede desactivar desde su propia sesión.', { extensions: { code: 'FORBIDDEN' } });
      }
      if (await Reservation.exists({ userId: userAuth.id, status: { $in: ['ACTIVE', 'CHECKED_IN'] } })) {
        throw new GraphQLError('Cancela o completa tu reserva antes de desactivar la cuenta.', { extensions: { code: 'ACCOUNT_BUSY' } });
      }
      await User.findByIdAndUpdate(userAuth.id, { isActive: false });
      return true;
    },
    registerVehicle: async (_, args, context) => {
      const userAuth = await checkAuth(context);
      return await Vehicle.create({ ...args, userId: userAuth.id });
    },
    updateVehicle: async (_, { id, ...args }, context) => {
      const userAuth = await checkAuth(context);
      const vehicle = await Vehicle.findOneAndUpdate({ _id: id, userId: userAuth.id }, args, { returnDocument: 'after' });
      if (!vehicle) throw new GraphQLError('Vehículo no encontrado', { extensions: { code: 'NOT_FOUND' } });
      return vehicle;
    },
    deleteVehicle: async (_, { id }, context) => {
      const userAuth = await checkAuth(context);

      const activeReservation = await Reservation.findOne({
        vehicleId: id,
        userId: userAuth.id,
        status: { $in: ['ACTIVE', 'CHECKED_IN'] }
      });

      if (activeReservation) {
        throw new GraphQLError(
          'No se puede eliminar un vehículo con reservaciones activas. Cancela o completa la reservación primero.',
          { extensions: { code: 'VEHICLE_IN_USE' } }
        );
      }

      const vehicle = await Vehicle.findOneAndUpdate(
        { _id: id, userId: userAuth.id },
        { isActive: false },
        { returnDocument: 'after' }
      );
      return !!vehicle;
    },
    createReservation: async (_, { spotId, vehicleId }, context) => {
      const userAuth = await checkAuth(context);

      checkRole(userAuth, ['STUDENT']);
      if (!vehicleId) {
        throw new GraphQLError('Registra un vehículo antes de reservar.', { extensions: { code: 'VEHICLE_REQUIRED' } });
      }
      const vehicle = await Vehicle.findOne({ _id: vehicleId, userId: userAuth.id, isActive: true });
      if (!vehicle) {
        throw new GraphQLError('Vehículo no disponible', { extensions: { code: 'NOT_FOUND' } });
      }
      const existingReservation = await Reservation.exists({
        userId: userAuth.id,
        status: { $in: ['ACTIVE', 'CHECKED_IN'] }
      });

      if (existingReservation) {
        throw new GraphQLError(
          'Ya tienes una reservación activa. Cancela o completa la actual antes de crear una nueva.',
          { extensions: { code: 'RESERVATION_ALREADY_EXISTS' } }
        );
      }

      const lotIds = await ParkingLot.find({ isActive: true }).distinct('_id');
      const spot = await ParkingSpot.findOneAndUpdate(
        { _id: spotId, lotId: { $in: lotIds }, type: { $ne: 'STAFF' }, status: 'AVAILABLE' },
        { status: 'RESERVED' },
        { returnDocument: 'after' }
      );

      if (!spot) throw new GraphQLError('El espacio ya no está disponible', { extensions: { code: 'SPOT_UNAVAILABLE' } });

      const now = new Date();
      const endTime = new Date(now.getTime() + config.reservationTtlMinutes * 60000);

      let reservation;
      try {
        reservation = await Reservation.create({
          userId: userAuth.id, vehicleId,
          vehicleSnapshot: { brand: vehicle.brand, model: vehicle.model, color: vehicle.color, plates: vehicle.plates, type: vehicle.type },
          spotId: spot._id, status: 'ACTIVE', startTime: now, endTime
        });
      } catch (error) {
        // Si otra solicitud ganó el índice único, devolver el cajón de esta solicitud.
        await ParkingSpot.updateOne({ _id: spot._id, status: 'RESERVED' }, { status: 'AVAILABLE' });
        if (error.code === 11000) {
          throw new GraphQLError('Ya tienes una reserva vigente.', { extensions: { code: 'RESERVATION_ALREADY_EXISTS' } });
        }
        throw error;
      }

      await saveNotification({
        userId: userAuth.id,
        message: `Reservación confirmada para el espacio ${spot.spotNumber}.`,
        type: 'RESERVATION_CONFIRMED'
      });

      return reservation;
    },
    cancelReservation: async (_, { reservationId }, context) => {
      const userAuth = await checkAuth(context);
      const reservation = await Reservation.findOneAndUpdate(
        { _id: reservationId, ...(userAuth.role === 'ADMIN' ? {} : { userId: userAuth.id }), status: 'ACTIVE' }, { status: 'CANCELLED' }
      );
      if (!reservation) throw new GraphQLError('Reservación no encontrada o ya procesada', { extensions: { code: 'NOT_FOUND' } });

      try {
        const released = await ParkingSpot.updateOne({ _id: reservation.spotId, status: 'RESERVED' }, { status: 'AVAILABLE' });
        if (!released.matchedCount) throw new Error('No se pudo liberar el cajón.');
      } catch (error) {
        await Reservation.updateOne({ _id: reservation._id, status: 'CANCELLED' }, { status: 'ACTIVE' });
        throw error;
      }

      await saveNotification({
        userId: reservation.userId,
        message: 'Tu reservación ha sido cancelada y el espacio liberado.',
        type: 'RESERVATION_CANCELLED'
      });
      return true;
    },
    generateAccessQr,
    validateAccessQr,
    registerExit: async (_, { reservationId }, context) => {
      const userAuth = await checkAuth(context);
      checkRole(userAuth, ['GUARD', 'ADMIN']);

      const reservation = await Reservation.findOneAndUpdate(
        { _id: reservationId, status: 'CHECKED_IN' }, { status: 'COMPLETED' }, { returnDocument: 'before' }
      );
      if (!reservation || reservation.status !== 'CHECKED_IN') throw new GraphQLError('No hay una entrada registrada para esta reservación', { extensions: { code: 'NOT_FOUND' } });

      try {
        const released = await ParkingSpot.updateOne({ _id: reservation.spotId, status: 'OCCUPIED' }, { status: 'AVAILABLE' });
        if (!released.matchedCount) throw new Error('No se pudo liberar el cajón.');
      } catch (error) {
        await Reservation.updateOne({ _id: reservation._id, status: 'COMPLETED' }, { status: 'CHECKED_IN' });
        throw error;
      }

      await saveAccessLog({
        userId: reservation.userId,
        spotId: reservation.spotId,
        action: 'EXIT'
      });

      await saveNotification({
        userId: reservation.userId,
        message: 'Salida registrada. ¡Gracias por usar ParkSmart!',
        type: 'EXIT_REGISTERED'
      });

      return true;
    },
    markNotificationAsRead: async (_, { notificationId }, context) => {
      const userAuth = await checkAuth(context);
      await Notification.findOneAndUpdate({ _id: notificationId, userId: userAuth.id }, { isRead: true });
      return true;
    },
  },

  // Field resolvers para mapear _id → id y relaciones
  User: {
    id: (parent) => parent._id.toString()
  },
  Vehicle: {
    id: (parent) => parent._id.toString()
  },
  ParkingLot: {
    id: (parent) => parent._id.toString()
  },
  ParkingSpot: {
    id: (parent) => parent._id.toString()
  },
  Reservation: {
    id: (parent) => parent._id.toString(),
    spot: async (parent) => {
      return await ParkingSpot.findById(parent.spotId).populate('lotId');
    },
    vehicle: async (parent) => {
      if (parent.vehicleSnapshot && parent.vehicleId) {
        const snapshot = typeof parent.vehicleSnapshot.toObject === 'function'
          ? parent.vehicleSnapshot.toObject()
          : parent.vehicleSnapshot;
        return { _id: parent.vehicleId._id || parent.vehicleId, ...snapshot };
      }
      return parent.vehicleId ? await Vehicle.findById(parent.vehicleId) : null;
    }
  },
  Notification: {
    id: (parent) => parent._id.toString()
  },
  QRCode: {
    id: (parent) => parent._id.toString()
  },
  AccessLog: {
    id: (parent) => parent._id.toString()
  }
};
