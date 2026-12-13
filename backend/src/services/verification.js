import { createHmac, randomInt } from 'node:crypto';
import { GraphQLError } from 'graphql';
import User from '../models/User.js';
import { config } from '../config/env.js';
import { sendVerificationEmail } from './emailService.js';

const fail = (code, message) => new GraphQLError(message, { extensions: { code } });
const pending = { isActive: true, emailVerified: { $ne: true } };
const normalize = (email) => email.trim().toLowerCase();
const digest = (email, code) =>
  createHmac('sha256', config.jwtSecret)
    .update('parksmart-email:' + email + ':' + code)
    .digest('hex');

export async function sendCode(user, { reuse = false } = {}) {
  const now = new Date();
  if (
    reuse &&
    user.verificationSentAt &&
    user.verificationCodeExpires > now &&
    user.verificationAttempts < config.maxVerificationAttempts
  )
    return;

  const code = String(randomInt(100000, 1000000));
  const hash = digest(user.email, code);
  const claimed = await User.findOneAndUpdate(
    {
      _id: user._id,
      ...pending,
      $or: [{ verificationSentAt: null }, { verificationSentAt: { $lte: new Date(now.getTime() - 60000) } }],
    },
    {
      $set: {
        verificationCode: hash,
        verificationSentAt: now,
        verificationCodeExpires: new Date(now.getTime() + config.verificationCodeTtlMinutes * 60000),
        verificationAttempts: 0,
      },
    },
  );
  if (!claimed) throw fail('TOO_MANY_REQUESTS', 'Espera un minuto antes de solicitar otro código.');
  try {
    await sendVerificationEmail(user.email, code);
  } catch {
    await User.updateOne(
      { _id: user._id, verificationCode: hash },
      {
        $unset: { verificationCode: 1, verificationCodeExpires: 1, verificationSentAt: 1 },
      },
    );
    throw fail('EMAIL_SEND_FAILED', 'No se pudo enviar el correo de verificación.');
  }
}

export async function requestVerificationCode(_, { email }) {
  const user = await User.findOne({ email: normalize(email), ...pending });
  if (user) await sendCode(user);
  return true;
}

export async function verifyEmail(_, { email, token }) {
  const address = normalize(email);
  const filter = {
    ...pending,
    email: address,
    verificationCodeExpires: { $gt: new Date() },
    verificationAttempts: { $lt: config.maxVerificationAttempts },
  };
  const hash = digest(address, token.trim());
  const user = await User.findOneAndUpdate(
    { ...filter, verificationCode: hash },
    {
      $set: { emailVerified: true, verificationAttempts: 0 },
      $unset: { verificationCode: 1, verificationCodeExpires: 1, verificationSentAt: 1 },
    },
  );
  if (user) return true;
  const attempt = await User.findOneAndUpdate(
    { ...filter, verificationCode: { $ne: hash } },
    { $inc: { verificationAttempts: 1 } },
    { returnDocument: 'after' },
  );
  if (attempt && attempt.verificationAttempts < config.maxVerificationAttempts) {
    throw fail('INVALID_VERIFICATION_CODE', 'El código es incorrecto.');
  }
  throw fail('VERIFICATION_EXPIRED', 'Solicita un código nuevo.');
}
