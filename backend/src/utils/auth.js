import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import { GraphQLError } from 'graphql';
import { config } from '../config/env.js';

export const generateToken = (user) => {
  return jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
};

export const verifyToken = (token) => {
  try {
    return jwt.verify(token, config.jwtSecret);
  } catch (error) {
    throw new GraphQLError('Token inválido o expirado', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
};

export const checkAuth = async (context) => {
  const authHeader = context.req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new GraphQLError('No se proporcionó token de autenticación', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
  const token = authHeader.split(' ')[1];
  const payload = verifyToken(token);
  const user = await User.findOne({ _id: payload.id, isActive: true, emailVerified: true }).select('_id role');
  if (!user) throw new GraphQLError('La cuenta requiere iniciar sesión de nuevo.', {
    extensions: { code: 'UNAUTHENTICATED' }
  });
  return { id: user.id, role: user.role };
};

export const checkRole = (user, allowedRoles) => {
  if (!allowedRoles.includes(user.role)) {
    throw new GraphQLError('No tienes permisos para realizar esta acción', {
      extensions: { code: 'FORBIDDEN' },
    });
  }
};
