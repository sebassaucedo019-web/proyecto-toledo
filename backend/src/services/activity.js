import AccessLog from '../models/AccessLog.js';
import Notification from '../models/Notification.js';

export function welcomeStudent(userId) {
  return saveNotification({
    userId, type: 'WELCOME',
    message: '¡Qué gusto tenerte en ParkSmart! Registra tu vehículo y elige un cajón. Aquí te avisaremos cuando se confirme tu reserva, tu entrada o tu salida.',
  });
}

export async function saveNotification(entry) {
  try {
    return await Notification.create(entry);
  } catch (error) {
    console.warn('No se pudo guardar una notificación.', error.code || 'DATABASE_ERROR');
    return null;
  }
}

export async function saveAccessLog(entry) {
  try {
    return await AccessLog.create(entry);
  } catch (error) {
    console.error('No se pudo guardar un movimiento de acceso.', error.code || 'DATABASE_ERROR');
    return null;
  }
}
