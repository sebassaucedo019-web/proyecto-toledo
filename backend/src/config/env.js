import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: process.env.PORT || 4000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  institutionalDomain: process.env.INSTITUTIONAL_EMAIL_DOMAIN?.trim().toLowerCase().replace(/^@/, ''),
  admin: {
    username: process.env.ADMIN_USERNAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  },
  qrTtlMinutes: parseInt(process.env.QR_TTL_MINUTES) || 15,
  reservationTtlMinutes: parseInt(process.env.RESERVATION_TTL_MINUTES) || 30,
  frontendOrigins: process.env.FRONTEND_ORIGINS ? process.env.FRONTEND_ORIGINS.split(',') : ['http://localhost:5173'],
  email: {
    service: process.env.EMAIL_SERVICE || 'gmail',
    user: process.env.EMAIL_USER,
    password: process.env.EMAIL_PASSWORD,
  },
  verificationCodeTtlMinutes: parseInt(process.env.VERIFICATION_CODE_TTL_MINUTES) || 15,
  maxVerificationAttempts: parseInt(process.env.MAX_VERIFICATION_ATTEMPTS) || 5,
};

if (!config.mongoUri || !config.jwtSecret || !config.institutionalDomain) {
  console.error('❌ Faltan variables de entorno críticas. Revisa tu archivo .env');
  process.exit(1);
}
