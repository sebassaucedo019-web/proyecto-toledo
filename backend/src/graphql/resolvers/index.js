import { GraphQLError } from 'graphql';
import User from '../../models/User.js';
import Vehicle from '../../models/Vehicle.js';
import ParkingLot from '../../models/ParkingLot.js';
import ParkingSpot from '../../models/ParkingSpot.js';
import Reservation from '../../models/Reservation.js';
import Notification from '../../models/Notification.js';
import AccessLog from '../../models/AccessLog.js';
import { generateToken, checkAuth, checkRole } from '../../utils/auth.js';
import { config } from '../../config/env.js';
import { sendCode, requestVerificationCode, verifyEmail } from '../../services/verification.js';
import { generateAccessQr, validateAccessQr } from '../../services/passes.js';

export const resolvers = {
  Query: {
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
    parkingLots: async () => {
      return await ParkingLot.find({ isActive: true });
    },
    parkingSpots: async (_, { zone }) => {
      const query = zone ? { zone } : {};
      return await ParkingSpot.find(query).populate('lotId');
    },
    availableSpots: async () => {
      return await ParkingSpot.find({ status: 'AVAILABLE' }).populate('lotId');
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
      const total = await ParkingSpot.countDocuments();
      const available = await ParkingSpot.countDocuments({ status: 'AVAILABLE' });
      const occupied = await ParkingSpot.countDocuments({ status: 'OCCUPIED' });
      return JSON.stringify({ total, available, occupied, percentage: total ? ((occupied/total)*100).toFixed(2) : 0 });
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
    register: async (_, args) => {
      args = { ...args, email: args.email.trim().toLowerCase() };
      if (!/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(args.email) || !args.email.endsWith('@' + config.institutionalDomain)) {
        throw new GraphQLError('Correo no permitido', { extensions: { code: 'EMAIL_NOT_ALLOWED' } });
      }
      const existingUser = await User.findOne({ $or: [{ email: args.email }, { username: args.username }] });
      if (existingUser) throw new GraphQLError('El correo o usuario ya existe', { extensions: { code: 'EMAIL_ALREADY_EXISTS' } });

      const user = await User.create(args);
      await sendCode(user);

      await Notification.create({
        userId: user._id,
        message: 'Bienvenido a ParkSmart Campus.',
        type: 'RESERVATION_CONFIRMED'
      });

      return { token: null, user };
    },
    login: async (_, { email, password }) => {
      const user = await User.findOne({ email: email.trim().toLowerCase() });
      if (!user || !user.isActive) throw new GraphQLError('Credenciales inválidas o cuenta desactivada', { extensions: { code: 'UNAUTHENTICATED' } });

      const isMatch = await user.comparePassword(password);
      if (!isMatch) throw new GraphQLError('Credenciales inválidas', { extensions: { code: 'UNAUTHENTICATED' } });

      if (!user.emailVerified) {
        await sendCode(user, { reuse: true });
        throw new GraphQLError('Correo no verificado. Solicita un código de verificación.', { extensions: { code: 'EMAIL_NOT_VERIFIED' } });
      }

      return { token: generateToken(user), user: { ...user.toObject(), password: undefined } };
    },
    verifyEmail,
    requestVerificationCode,
    updateMyProfile: async (_, args, context) => {
      const userAuth = await checkAuth(context);
      const user = await User.findByIdAndUpdate(userAuth.id, args, { returnDocument: 'after' }).select('-password');
      return user;
    },
    deactivateUser: async (_, __, context) => {
      const userAuth = await checkAuth(context);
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

      if (vehicleId && !await Vehicle.exists({ _id: vehicleId, userId: userAuth.id, isActive: true })) {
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

      const spot = await ParkingSpot.findOneAndUpdate(
        { _id: spotId, status: 'AVAILABLE' },
        { status: 'RESERVED' },
        { returnDocument: 'after' }
      );

      if (!spot) throw new GraphQLError('El espacio ya no está disponible', { extensions: { code: 'SPOT_UNAVAILABLE' } });

      const now = new Date();
      const endTime = new Date(now.getTime() + config.reservationTtlMinutes * 60000);

      let reservation;
      try {
        reservation = await Reservation.create({
          userId: userAuth.id, vehicleId: vehicleId || undefined,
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

      await Notification.create({
        userId: userAuth.id,
        message: `Reservación confirmada para el espacio ${spot.spotNumber}.`,
        type: 'RESERVATION_CONFIRMED'
      });

      return reservation;
    },
    cancelReservation: async (_, { reservationId }, context) => {
      const userAuth = await checkAuth(context);
      const reservation = await Reservation.findOneAndUpdate(
        { _id: reservationId, userId: userAuth.id, status: 'ACTIVE' }, { status: 'CANCELLED' }
      );
      if (!reservation) throw new GraphQLError('Reservación no encontrada o ya procesada', { extensions: { code: 'NOT_FOUND' } });

      await ParkingSpot.findByIdAndUpdate(reservation.spotId, { status: 'AVAILABLE' });

      await Notification.create({
        userId: userAuth.id,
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

      await ParkingSpot.findByIdAndUpdate(reservation.spotId, { status: 'AVAILABLE' });

      await AccessLog.create({
        userId: reservation.userId,
        spotId: reservation.spotId,
        action: 'EXIT'
      });

      await Notification.create({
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
    createParkingSpot: async (_, args, context) => {
      const userAuth = await checkAuth(context);
      checkRole(userAuth, ['ADMIN']);
      return await ParkingSpot.create(args);
    },
    updateParkingSpot: async (_, { id, status }, context) => {
      const userAuth = await checkAuth(context);
      checkRole(userAuth, ['ADMIN']);
      return await ParkingSpot.findByIdAndUpdate(id, { status }, { returnDocument: 'after' });
    }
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
      return await ParkingSpot.findById(parent.spotId);
    },
    vehicle: async (parent) => {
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
