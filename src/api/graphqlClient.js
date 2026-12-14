const configuredOrigin = import.meta.env.VITE_API_ORIGIN?.trim().replace(/\/+$/, '');
export const endpoint = import.meta.env.VITE_GRAPHQL_URL || (configuredOrigin
  ? configuredOrigin + '/graphql'
  : 'http://localhost:4000/graphql');
const usesRender = /^https:\/\/[a-z0-9-]+\.onrender\.com\//i.test(endpoint);
let lastResponseAt = 0;

export class GraphQLError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'GraphQLError';
    this.code = code;
  }
}

const messages = {
  'Invalid credentials': 'Correo o contraseña incorrectos.',
  'User account is deactivated': 'Esta cuenta está desactivada.',
  'Username or email is already registered': 'Ese usuario o correo ya está registrado.',
  UNAUTHENTICATED: 'La sesión venció. Inicia sesión de nuevo.',
  FORBIDDEN: 'Tu cuenta no tiene permiso para realizar esta acción.',
  BAD_USER_INPUT: 'Revisa los datos e inténtalo de nuevo.',
  NOT_FOUND: 'El elemento que buscas ya no está disponible.',
  EMAIL_NOT_ALLOWED: 'Ingresa tu correo institucional.',
  GOOGLE_REQUIRED: 'El acceso cambió. Actualiza la página y continúa con Google.',
  GOOGLE_UNAVAILABLE: 'El acceso de Google no está disponible. Actualiza la página.',
  GOOGLE_INVALID: 'No se pudo verificar tu sesión con Google. Vuelve a seleccionar la cuenta.',
  GOOGLE_CONFLICT: 'No se pudo vincular tu cuenta. Pide a administración que revise tu correo institucional.',
  EMAIL_ALREADY_EXISTS: 'Ese usuario o correo ya está registrado.',
  ACCOUNT_BUSY: 'La cuenta tiene una reserva vigente. Termina la reserva antes de modificarla.',
  ZONE_EXISTS: 'Ya existe una zona con ese nombre.',
  SCHEDULE_CONFLICT: 'Hay clases que se traslapan. Ajusta las horas del horario.',
  SPOT_EXISTS: 'Ya existe ese cajón en esta zona.',
  VEHICLE_REQUIRED: 'Registra un vehículo antes de reservar.',
  VEHICLE_IN_USE: 'El vehículo tiene una reserva vigente.',
  INVALID_CREDENTIALS: 'Correo o contraseña incorrectos.',
  USER_DEACTIVATED: 'Esta cuenta está desactivada.',
  SPOT_UNAVAILABLE: 'Este cajón ya no está disponible. Elige otro.',
  RESERVATION_EXPIRED: 'La reserva venció. Elige otro cajón para continuar.',
  RESERVATION_ALREADY_EXISTS: 'Ya tienes una reserva activa.',
  QR_EXPIRED: 'El pase venció. Solicita uno nuevo.',
  QR_ALREADY_USED: 'La entrada ya está registrada. Para salir, elige Salida y escanea el pase.',
  INVALID_EXIT_QR: 'Este pase no tiene una entrada pendiente de salida. Revisa el código y la operación.',
  INVALID_QR: 'El código no corresponde a un pase válido.',
  INVALID_SCAN: 'Esta lectura ya no está disponible. Escanea de nuevo el pase del alumno.',
  GRAPHQL_VALIDATION_FAILED: 'Esta función todavía no está disponible en el servicio.',
};

export async function graphqlRequest({ query, variables = {}, token }) {
  const controller = new AbortController();
  // Render Free puede tardar un minuto en arrancar tras 15 minutos sin tráfico.
  const mayBeAsleep = usesRender && Date.now() - lastResponseAt >= 15 * 60_000;
  const timeout = setTimeout(() => controller.abort(), mayBeAsleep ? 90_000 : 18_000);
  let response, payload;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
      cache: 'no-store',
    });
    payload = await response.json().catch(() => null);
    if (payload?.data || payload?.errors) lastResponseAt = Date.now();
  } catch {
    throw new GraphQLError('No pudimos conectar con ParkSmart. Vuelve a intentarlo en un momento.', 'NETWORK_ERROR');
  } finally {
    clearTimeout(timeout);
  }
  const error = payload?.errors?.[0];
  if (error || !response.ok || !payload?.data) {
    const code = error?.code || error?.extensions?.code || ({ 401: 'UNAUTHENTICATED', 403: 'FORBIDDEN', 429: 'TOO_MANY_REQUESTS' })[response.status] || 'INVALID_RESPONSE';
    const message = Object.hasOwn(messages, error?.message) ? messages[error.message] : messages[code];
    throw new GraphQLError(message || 'No se pudo completar la solicitud. Inténtalo de nuevo.', code);
  }
  return payload.data;
}
