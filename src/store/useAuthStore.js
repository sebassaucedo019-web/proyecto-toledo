import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { graphqlRequest, GraphQLError } from '../api/graphqlClient';
import { isInstitutionalEmail, institutionalEmailHint } from '../api/institutionalEmail';
import { GOOGLE_LOGIN_MUTATION, LOGIN_MUTATION, ME_QUERY, REGISTER_MUTATION, UPDATE_PROFILE_MUTATION } from '../api/operations';

function checkAccount(user) {
  if (!user?.id || !user.isActive || !isInstitutionalEmail(user.email)) {
    throw new GraphQLError('Se necesita una cuenta institucional activa.', 'UNAUTHENTICATED');
  }
  const { firstName, lastName, phone, controlNumber, ...account } = user;
  return { ...account, profile: { firstName, lastName, phone, controlNumber } };
}

export const useAuthStore = create(persist((set, get) => ({
  token: null,
  user: null,
  logout() {
    window.google?.accounts?.id?.disableAutoSelect();
    set({ token: null, user: null });
  },
  async authenticateGoogle(credential) {
    const { loginWithGoogle } = await graphqlRequest({ query: GOOGLE_LOGIN_MUTATION, variables: { credential } });
    if (!loginWithGoogle?.token) throw new Error('No se recibió una sesión válida. Vuelve a intentarlo.');
    set({ token: loginWithGoogle.token, user: null });
  },
  async authenticate(mode, values) {
    if (!['login', 'register'].includes(mode)) throw new Error('Acción de acceso no válida.');
    const email = values.email.trim().toLowerCase();
    if (!isInstitutionalEmail(email)) throw new Error(institutionalEmailHint);
    const query = mode === 'register' ? REGISTER_MUTATION : LOGIN_MUTATION;
    let result;
    try {
      const response = await graphqlRequest({ query, variables: { ...values, email } });
      result = response[mode];
    } catch (error) {
      if (mode === 'login' && error.code === 'UNAUTHENTICATED') throw new Error('Correo o contraseña incorrectos.');
      throw error;
    }
    if (!result?.token) throw new Error('No se recibió una sesión válida. Vuelve a intentarlo.');
    set({ token: result.token, user: null });
    return true;
  },
  async request(query, variables) {
    const { token } = get();
    if (!token) throw new Error('Inicia sesión para continuar.');
    try {
      const data = await graphqlRequest({ query, variables, token });
      if (get().token !== token) throw new Error('La sesión cambió.');
      return data;
    } catch (error) {
      if (get().token === token && ['UNAUTHENTICATED', 'USER_DEACTIVATED'].includes(error.code)) get().logout();
      throw error;
    }
  },
  async fetchMe() {
    try {
      const data = await get().request(ME_QUERY);
      set({ user: checkAccount(data.me) });
    } catch (error) {
      if (['NOT_FOUND', 'UNAUTHENTICATED'].includes(error.code)) get().logout();
      throw error;
    }
  },
  async updateProfile(input) {
    const data = await get().request(UPDATE_PROFILE_MUTATION, input);
    set({ user: { ...get().user, profile: data.updateMyProfile } });
  },
}), {
  name: 'parksmart-auth-storage',
  partialize: state => ({ token: state.token }),
  merge: (saved, current) => ({ ...current, token: saved?.token || null }),
}));
