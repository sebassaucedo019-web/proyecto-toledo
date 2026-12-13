const endpoint = import.meta.env.VITE_GRAPHQL_URL || 'http://localhost:4000/graphql';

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
  EMAIL_ALREADY_EXISTS: 'Ese usuario o correo ya está registrado.',
  EMAIL_NOT_VERIFIED: 'Confirma tu correo con el código que recibiste.',
  INVALID_VERIFICATION_CODE: 'El código es incorrecto o ya venció.',
  VERIFICATION_EXPIRED: 'El código venció o agotaste los intentos. Solicita uno nuevo.',
  EMAIL_SEND_FAILED: 'No se pudo enviar el código. Intenta iniciar sesión más tarde para solicitar otro.',
  VEHICLE_IN_USE: 'El vehículo tiene una reserva vigente.',
  INVALID_CREDENTIALS: 'Correo o contraseña incorrectos.',
  USER_DEACTIVATED: 'Esta cuenta está desactivada.',
  SPOT_UNAVAILABLE: 'Este cajón ya no está disponible. Elige otro.',
  RESERVATION_EXPIRED: 'La reserva venció. Elige otro cajón para continuar.',
  RESERVATION_ALREADY_EXISTS: 'Ya tienes una reserva activa.',
  QR_EXPIRED: 'El pase venció. Solicita uno nuevo.',
  QR_ALREADY_USED: 'Este pase ya fue utilizado.',
  INVALID_QR: 'El código no corresponde a un pase válido.',
  GRAPHQL_VALIDATION_FAILED: 'Esta función todavía no está disponible en el servicio.',
  TOO_MANY_REQUESTS: 'Espera un minuto antes de volver a solicitar el código.',
};

export async function graphqlRequest({ query, variables = {}, token }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);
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
