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
import { sendVerificationEmail } from '../../services/emailService.js';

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
      return await AccessLog.find()
        .populate('userId')
        .populate('spotId')
        .sort({ timestamp: -1 })
        .limit(50);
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
        message: 'Cuenta creada. Verifica tu correo para activar todas las funcionalidades.',
        type: 'RESERVATION_CONFIRMED'
      });
      
      return { token, user: { ...user.toObject(), password: undefined } };
    },
    login: async (_, { email, password }) => {
      const user = await User.findOne({ email });
      if (!user || !user.isActive) throw new GraphQLError('Credenciales inválidas o cuenta desactivada', { extensions: { code: 'UNAUTHENTICATED' } });
      
      const isMatch = await user.comparePassword(password);
      if (!isMatch) throw new GraphQLError('Credenciales inválidas', { extensions: { code: 'UNAUTHENTICATED' } });

      if (!user.emailVerified) {
        throw new GraphQLError('Correo no verificado. Solicita un código de verificación.', { extensions: { code: 'EMAIL_NOT_VERIFIED' } });
      }

      return { token: generateToken(user), user: { ...user.toObject(), password: undefined } };
    },
    verifyEmail: async (_, { token }) => {
      const user = await User.findById(token);
      if (!user) throw new GraphQLError('Usuario no encontrado', { extensions: { code: 'NOT_FOUND' } });
      
      if (user.emailVerified) {
        throw new GraphQLError('El correo ya está verificado', { extensions: { code: 'ALREADY_VERIFIED' } });
      }
      
      if (user.verificationAttempts >= config.maxVerificationAttempts) {
        throw new GraphQLError('Demasiados intentos. Solicita un nuevo código.', { extensions: { code: 'MAX_ATTEMPTS_EXCEEDED' } });
      }
      
      if (!user.verificationCode || user.verificationCodeExpires < new Date()) {
        throw new GraphQLError('Código de verificación expirado', { extensions: { code: 'VERIFICATION_EXPIRED' } });
      }
      
      user.emailVerified = true;
      user.verificationCode = undefined;
      user.verificationCodeExpires = undefined;
      await user.save();
      
      await Notification.create({
        userId: user._id,
        message: 'Correo verificado exitosamente.',
        type: 'RESERVATION_CONFIRMED'
      });
      
      return true;
    },
    requestVerificationCode: async (_, __, context) => {
      const userAuth = checkAuth(context);
      const user = await User.findById(userAuth.id);
      
      if (user.emailVerified) {
        throw new GraphQLError('El correo ya está verificado', { extensions: { code: 'ALREADY_VERIFIED' } });
      }
      
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + config.verificationCodeTtlMinutes * 60000);
      
      user.verificationCode = code;
      user.verificationCodeExpires = expiresAt;
      user.verificationAttempts = 0;
      await user.save();
      
      try {
        await sendVerificationEmail(user.email, code);
      } catch (error) {
        console.error('Error enviando email:', error);
        throw new GraphQLError('Error al enviar el código de verificación', { extensions: { code: 'EMAIL_SEND_FAILED' } });
      }
      
      return true;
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
        { new: true }
      );
      return !!vehicle;
    },
    createReservation: async (_, { spotId, vehicleId }, context) => {
      const userAuth = checkAuth(context);
      
      const existingReservation = await Reservation.findOne({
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
      const reservation = await Reservation.findOne({ 
        _id: reservationId, 
        userId: userAuth.id, 
        status: { $in: ['ACTIVE', 'CHECKED_IN'] } 
      });
      if (!reservation) throw new GraphQLError('Reservación no válida para generar QR', { extensions: { code: 'NOT_FOUND' } });

      // Invalidar todos los QR anteriores de esta reservación
      await QRCode.updateMany(
        { reservationId: reservation._id, isValidated: false },
        { $set: { isValidated: true, expiresAt: new Date() } }
      );

      const rawToken = crypto.randomBytes(16).toString('hex');
      const bcrypt = (await import('bcryptjs')).default;
      const hash = await bcrypt.hash(rawToken, 10);
      
      // El QR expira en el mínimo entre su TTL y el endTime de la reserva
      const qrTtlDate = new Date(Date.now() + config.qrTtlMinutes * 60000);
      const expiresAt = qrTtlDate < reservation.endTime ? qrTtlDate : reservation.endTime;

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

      // Verificar hash del token (seguridad)
      const bcrypt = (await import('bcryptjs')).default;
      const isValidToken = await bcrypt.compare(rawToken, qr.hash);
      if (!isValidToken) {
        throw new GraphQLError('Código QR inválido', { extensions: { code: 'INVALID_QR' } });
      }

      const reservation = qr.reservationId;

      // Verificar vigencia de la reserva
      if (reservation.endTime < new Date()) {
        throw new GraphQLError('La reservación ha vencido', { extensions: { code: 'RESERVATION_EXPIRED' } });
      }

      // Marcar como validado de forma atómica (evita concurrencia)
      const updatedQr = await QRCode.findOneAndUpdate(
        { _id: qr._id, isValidated: false },
        { $set: { isValidated: true } },
        { new: true }
      );

      if (!updatedQr) {
        throw new GraphQLError('El código QR ya fue utilizado', { extensions: { code: 'QR_ALREADY_USED' } });
      }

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