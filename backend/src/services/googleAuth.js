import { randomBytes } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { GraphQLError } from 'graphql';
import { config } from '../config/env.js';
import User from '../models/User.js';
import { generateToken } from '../utils/auth.js';
import { saveNotification } from './activity.js';

const google = new OAuth2Client();

function reject(code, message) {
  throw new GraphQLError(message, { extensions: { code } });
}

export function requireManualAccess() {
  if (config.googleClientId) reject('GOOGLE_REQUIRED', 'Continúa con Google para entrar.');
}

async function verifyIdentity(credential) {
  if (!config.googleClientId) reject('GOOGLE_UNAVAILABLE', 'Google no está configurado.');
  let claims;
  try {
    if (!credential || credential.length > 8192) throw new Error();
    const ticket = await google.verifyIdToken({ idToken: credential, audience: config.googleClientId });
    claims = ticket.getPayload();
  } catch {
    // El error original puede contener la credencial completa.
    reject('GOOGLE_INVALID', 'Google no pudo verificar la sesión.');
  }
  const email = claims?.email?.trim().toLowerCase();
  const domain = config.institutionalDomain;
  if (!claims?.sub || claims.email_verified !== true || claims.hd?.toLowerCase() !== domain ||
      !/^[^\s@]+@[^\s@]+$/.test(email || '') || !email.endsWith('@' + domain)) {
    reject('EMAIL_NOT_ALLOWED', 'Selecciona tu cuenta institucional de Google.');
  }
  return { email, sub: claims.sub, givenName: claims.given_name, familyName: claims.family_name };
}

async function findOrCreateUser({ email, sub, givenName, familyName }) {
  // Vincula la cuenta anterior una sola vez y nunca sustituye un identificador de Google.
  const existing = await User.findOne({ email });
  if (existing) {
    if (!existing.isActive) reject('USER_DEACTIVATED', 'La cuenta está desactivada.');
    if (existing.googleSubject === sub) return existing;
    if (existing.googleSubject) reject('GOOGLE_CONFLICT', 'La cuenta ya está vinculada.');
    return User.findOneAndUpdate(
      { _id: existing._id, email, isActive: true, googleSubject: { $exists: false } },
      { $set: { googleSubject: sub } },
      { returnDocument: 'after' },
    );
  }

  const local = email.split('@')[0];
  const taken = await User.exists({ username: local });
  const user = await User.create({
    googleSubject: sub, email, role: 'STUDENT',
    username: taken ? local + '-' + randomBytes(4).toString('hex') : local,
    name: givenName?.trim() || local,
    lastName: familyName?.trim() || 'Estudiante',
    controlNumber: /^\d{14}$/.test(local) ? local : undefined,
  });
  await saveNotification({ userId: user._id, message: 'Bienvenido a ParkSmart Campus.' });
  return user;
}

export async function loginWithGoogle(credential) {
  const identity = await verifyIdentity(credential);
  let user;
  try {
    user = await findOrCreateUser(identity);
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
  // Dos respuestas simultáneas solo son equivalentes si coinciden el correo y el sub.
  if (!user) user = await User.findOne({ email: identity.email, googleSubject: identity.sub });
  if (!user?.isActive) reject('GOOGLE_CONFLICT', 'No se pudo vincular la cuenta.');
  return { token: generateToken(user, 'google'), user };
}
