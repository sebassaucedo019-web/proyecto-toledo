import nodemailer from 'nodemailer';
import { config } from '../config/env.js';

const transporter = nodemailer.createTransport({
  service: config.email.service,
  auth: {
    user: config.email.user,
    pass: config.email.password,
  },
});

export const sendVerificationEmail = async (email, code) => {
  const mailOptions = {
    from: config.email.user,
    to: email,
    subject: 'Verificación de correo - ParkSmart Campus',
    html: `
      <h1>Verificación de correo</h1>
      <p>Tu código de verificación es:</p>
      <h2 style="color: #007bff; font-size: 32px; letter-spacing: 5px;">${code}</h2>
      <p>Este código expira en ${config.verificationCodeTtlMinutes} minutos.</p>
      <p>Si no solicitaste esta verificación, ignora este correo.</p>
    `,
  };

  await transporter.sendMail(mailOptions);
};