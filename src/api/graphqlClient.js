const GRAPHQL_URL = import.meta.env.VITE_GRAPHQL_URL || 'http://localhost:4000/';

export class GraphQLError extends Error {
  constructor(message, code = 'GRAPHQL_ERROR') {
    super(message);
    this.name = 'GraphQLError';
    this.code = code;
  }
}

const friendlyErrors = {
  'Invalid credentials': 'Correo o contraseña incorrectos.',
  'User account is deactivated': 'La cuenta fue desactivada por un administrador.',
  'Authentication required': 'Inicia sesión para continuar.',
  'Admin access required': 'Esta acción requiere permisos de administrador.',
  'Username or email is already registered': 'Ese usuario o correo ya está registrado.',
  'Password must be at least 6 characters long': 'La contraseña debe tener al menos 6 caracteres.',
  'User not found': 'No se encontró la cuenta solicitada.',
};

export async function graphqlRequest({ query, variables = {}, token }) {
  let response;
  try {
    response = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ query, variables }),
    });
  } catch {
    throw new GraphQLError('No se pudo conectar al backend. Revisa que MongoDB y el servidor estén encendidos.', 'NETWORK_ERROR');
  }
  const payload = await response.json().catch(() => null);
  if (!payload) throw new GraphQLError('El servidor respondió con un formato inválido.', 'INVALID_RESPONSE');
  if (payload.errors?.length) {
    const error = payload.errors[0];
    const code = error.extensions?.code || 'GRAPHQL_ERROR';
    const message = friendlyErrors[error.message] || (code === 'UNAUTHENTICATED' ? 'Tu sesión venció. Inicia sesión nuevamente.' : error.message);
    throw new GraphQLError(message, code);
  }
  if (!response.ok) throw new GraphQLError('No se pudo completar la solicitud.', `HTTP_${response.status}`);
  return payload.data;
}
