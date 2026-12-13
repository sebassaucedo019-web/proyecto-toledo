import AccessLog from '../models/AccessLog.js';
import Notification from '../models/Notification.js';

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
