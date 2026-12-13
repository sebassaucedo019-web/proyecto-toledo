import { GraphQLError } from 'graphql';
import User from '../../models/User.js';
import Vehicle from '../../models/Vehicle.js';
import ParkingLot from '../../models/ParkingLot.js';
import ParkingSpot from '../../models/ParkingSpot.js';
import Reservation from '../../models/Reservation.js';
import QRCode from '../../models/QRCode.js';
import Notification from '../../models/Notification.js';
import AccessLog from '../../models/AccessLog.js';
import { generateToken, checkAuth, checkRole } from '../../utils/auth.js';
import { config } from '../../config/env.js';
import crypto from 'crypto';

export const resolvers = {
  Query: {
    me: async (_, __, context) => {
      const userAuth = checkAuth(context);
      const user = await User.findById(userAuth.id).select('-password');
      if (!user || !user.isActive) throw new GraphQLError('Usuario no encontrado o desactivado', { extensions: { code: 'NOT_FOUND' } });
      return user;
    },
    users: async (_, __, context) => {
      const userAuth = checkAuth(context);
      checkRole(userAuth, ['ADMIN']);
      return await User.find().select('-password');
    },
    myVehicles: async (_, __, context) => {
      const userAuth = checkAuth(context);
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
      const userAuth = checkAuth(context);
      return await Reservation.findOne({ userId: userAuth.id, status: { $in: ['ACTIVE', 'CHECKED_IN'] } }).populate('spotId vehicleId');
    },
    myReservationHistory: async (_, __, context) => {
      const userAuth = checkAuth(context);
      return await Reservation.find({ userId: userAuth.id, status: { $in: ['COMPLETED', 'CANCELLED', 'EXPIRED'] } }).sort({ createdAt: -1 });
    },
    myNotifications: async (_, __, context) => {
      const userAuth = checkAuth(context);
      return await Notification.find({ userId: userAuth.id }).sort({ createdAt: -1 });
    },
    parkingStatistics: async () => {
      const total = await ParkingSpot.countDocuments();
      const available = await ParkingSpot.countDocuments({ status: 'AVAILABLE' });
      const occupied = await ParkingSpot.countDocuments({ status: 'OCCUPIED' });
      return JSON.stringify({ total, available, occupied, percentage: total ? ((occupied/total)*100).toFixed(2) : 0 });
    },
    accessLogs: async (_, __, context) => {
      const userAuth = checkAuth(context);
      checkRole(userAuth, ['ADMIN', 'GUARD']);
      return await AccessLog.find().populate('userId spotId').sort({ timestamp: -1 }).limit(50);
    }
  },

  Mutation: {
    register: async (_, args) => {
      if (!args.email.endsWith(`@${config.institutionalDomain}`)) {
        throw new GraphQLError('Correo no permitido', { extensions: { code: 'EMAIL_NOT_ALLOWED' } });
      }
      const existingUser = await User.findOne({ $or: [{ email: args.email }, { username: args.username }] });
      if (existingUser) throw new GraphQLError('El correo o usuario ya existe', { extensions: { code: 'EMAIL_ALREADY_EXISTS' } });

      const user = await User.create(args);
      const token = generateToken(user);
      
      await Notification.create({
        userId: user._id,
        message: 'Bienvenido a ParkSmart Campus. Tu cuenta ha sido creada.',
        type: 'RESERVATION_CONFIRMED'
      });
      
      return { token, user: { ...user.toObject(), password: undefined } };
    },
    login: async (_, { email, password }) => {
      const user = await User.findOne({ email });
      if (!user || !user.isActive) throw new GraphQLError('Credenciales inválidas o cuenta desactivada', { extensions: { code: 'UNAUTHENTICATED' } });
      
      const isMatch = await user.comparePassword(password);
      if (!isMatch) throw new GraphQLError('Credenciales inválidas', { extensions: { code: 'UNAUTHENTICATED' } });

      return { token: generateToken(user), user: { ...user.toObject(), password: undefined } };
    },
    updateMyProfile: async (_, args, context) => {
      const userAuth = checkAuth(context);
      const user = await User.findByIdAndUpdate(userAuth.id, args, { new: true }).select('-password');
      return user;
    },
    deactivateUser: async (_, __, context) => {
      const userAuth = checkAuth(context);
      await User.findByIdAndUpdate(userAuth.id, { isActive: false });
      return true;
    },
    registerVehicle: async (_, args, context) => {
      const userAuth = checkAuth(context);
      return await Vehicle.create({ ...args, userId: userAuth.id });
    },
    updateVehicle: async (_, { id, ...args }, context) => {
      const userAuth = checkAuth(context);
      const vehicle = await Vehicle.findOneAndUpdate({ _id: id, userId: userAuth.id }, args, { new: true });
      if (!vehicle) throw new GraphQLError('Vehículo no encontrado', { extensions: { code: 'NOT_FOUND' } });
      return vehicle;
    },
    deleteVehicle: async (_, { id }, context) => {
      const userAuth = checkAuth(context);
      const vehicle = await Vehicle.findOneAndUpdate({ _id: id, userId: userAuth.id }, { isActive: false }, { new: true });
      return !!vehicle;
    },
    createReservation: async (_, { spotId, vehicleId }, context) => {
      const userAuth = checkAuth(context);
      
      // Operación atómica para evitar doble reserva
      const spot = await ParkingSpot.findOneAndUpdate(
        { _id: spotId, status: 'AVAILABLE' },
        { status: 'RESERVED' },
        { new: true }
      );
      
      if (!spot) throw new GraphQLError('El espacio ya no está disponible', { extensions: { code: 'SPOT_UNAVAILABLE' } });

      const now = new Date();
      const endTime = new Date(now.getTime() + config.reservationTtlMinutes * 60000);

      const reservation = await Reservation.create({
        userId: userAuth.id,
        vehicleId: vehicleId || undefined,
        spotId: spot._id,
        status: 'ACTIVE',
        startTime: now,
        endTime
      });

      await Notification.create({
        userId: userAuth.id,
        message: `Reservación confirmada para el espacio ${spot.spotNumber}.`,
        type: 'RESERVATION_CONFIRMED'
      });

      return reservation;
    },
    cancelReservation: async (_, { reservationId }, context) => {
      const userAuth = checkAuth(context);
      const reservation = await Reservation.findOne({ _id: reservationId, userId: userAuth.id, status: 'ACTIVE' });
      if (!reservation) throw new GraphQLError('Reservación no encontrada o ya procesada', { extensions: { code: 'NOT_FOUND' } });

      reservation.status = 'CANCELLED';
      await reservation.save();
      
      await ParkingSpot.findByIdAndUpdate(reservation.spotId, { status: 'AVAILABLE' });
      
      await Notification.create({
        userId: userAuth.id,
        message: 'Tu reservación ha sido cancelada y el espacio liberado.',
        type: 'RESERVATION_CANCELLED'
      });
      return true;
    },
    generateAccessQr: async (_, { reservationId }, context) => {
      const userAuth = checkAuth(context);
      const reservation = await Reservation.findOne({ _id: reservationId, userId: userAuth.id, status: { $in: ['ACTIVE', 'CHECKED_IN'] } });
      if (!reservation) throw new GraphQLError('Reservación no válida para generar QR', { extensions: { code: 'NOT_FOUND' } });

      const rawToken = crypto.randomBytes(16).toString('hex');
      const bcrypt = (await import('bcryptjs')).default;
      const hash = await bcrypt.hash(rawToken, 10);
      const expiresAt = new Date(Date.now() + config.qrTtlMinutes * 60000);

      const qr = await QRCode.create({
        reservationId: reservation._id,
        hash,
        expiresAt
      });

      return { qrData: `${reservationId}|${rawToken}`, expiresAt };
    },
    validateAccessQr: async (_, { qrCode }, context) => {
      const userAuth = checkAuth(context);
      checkRole(userAuth, ['GUARD', 'ADMIN']);

      const [reservationId, rawToken] = qrCode.split('|');
      if (!reservationId || !rawToken) throw new GraphQLError('Formato de QR inválido', { extensions: { code: 'INVALID_QR' } });

      const qr = await QRCode.findOne({ reservationId }).populate({
        path: 'reservationId',
        match: { status: { $in: ['ACTIVE', 'CHECKED_IN'] } }
      });

      if (!qr || !qr.reservationId) throw new GraphQLError('QR inválido o reservación inexistente', { extensions: { code: 'INVALID_QR' } });
      if (qr.expiresAt < new Date()) throw new GraphQLError('El código QR ha expirado', { extensions: { code: 'QR_EXPIRED' } });
      if (qr.isValidated) throw new GraphQLError('El código QR ya fue utilizado', { extensions: { code: 'QR_ALREADY_USED' } });

      qr.isValidated = true;
      await qr.save();

      const reservation = qr.reservationId;
      if (reservation.status === 'ACTIVE') {
        reservation.status = 'CHECKED_IN';
        await reservation.save();
        await ParkingSpot.findByIdAndUpdate(reservation.spotId, { status: 'OCCUPIED' });
      }

      await AccessLog.create({
        userId: reservation.userId,
        spotId: reservation.spotId,
        qrId: qr._id,
        action: 'ENTRY'
      });

      await Notification.create({
        userId: reservation.userId,
        message: 'Entrada registrada exitosamente.',
        type: 'ENTRY_REGISTERED'
      });

      return true;
    },
    registerExit: async (_, { reservationId }, context) => {
      const userAuth = checkAuth(context);
      checkRole(userAuth, ['GUARD', 'ADMIN']);
      
      const reservation = await Reservation.findById(reservationId);
      if (!reservation || reservation.status !== 'CHECKED_IN') throw new GraphQLError('No hay una entrada registrada para esta reservación', { extensions: { code: 'NOT_FOUND' } });

      reservation.status = 'COMPLETED';
      await reservation.save();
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
      const userAuth = checkAuth(context);
      await Notification.findOneAndUpdate({ _id: notificationId, userId: userAuth.id }, { isRead: true });
      return true;
    },
    createParkingSpot: async (_, args, context) => {
      const userAuth = checkAuth(context);
      checkRole(userAuth, ['ADMIN']);
      return await ParkingSpot.create(args);
    },
    updateParkingSpot: async (_, { id, status }, context) => {
      const userAuth = checkAuth(context);
      checkRole(userAuth, ['ADMIN']);
      return await ParkingSpot.findByIdAndUpdate(id, { status }, { new: true });
    }
  },

  // Field resolvers para mapear nombres de GraphQL a nombres de modelo
  Reservation: {
    spot: async (parent) => {
      return await ParkingSpot.findById(parent.spotId);
    },
    vehicle: async (parent) => {
      return parent.vehicleId ? await Vehicle.findById(parent.vehicleId) : null;
    }
  }
};