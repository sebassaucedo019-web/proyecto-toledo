import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { graphqlRequest, GraphQLError } from '../api/graphqlClient';
import { isInstitutionalEmail, institutionalEmailHint } from '../api/institutionalEmail';
import { LOGIN_MUTATION, ME_QUERY, REGISTER_MUTATION, UPDATE_PROFILE_MUTATION, VERIFY_EMAIL, RESEND_CODE } from '../api/operations';

function checkAccount(user) {
  if (!user?.id || !user.isActive || !user.emailVerified || !isInstitutionalEmail(user.email)) {
    throw new GraphQLError('Se necesita una cuenta institucional activa.', 'UNAUTHENTICATED');
  }
  const { firstName, lastName, phone, controlNumber, ...account } = user;
  return { ...account, profile: { firstName, lastName, phone, controlNumber } };
}

export const useAuthStore = create(persist((set, get) => ({
  token: null,
  user: null,
  logout: () => set({ token: null, user: null }),
  async resendCode(email) {
    const response = await graphqlRequest({ query: RESEND_CODE, variables: { email } });
    if (!response.requestVerificationCode) throw new Error('No se pudo reenviar el código.');
  },
  async authenticate(mode, values) {
    const email = values.email.trim().toLowerCase();
    if (!isInstitutionalEmail(email)) throw new Error(institutionalEmailHint);
    const query = { login: LOGIN_MUTATION, register: REGISTER_MUTATION, verifyEmail: VERIFY_EMAIL }[mode];
    const input = { ...values, email };
    let result;
    try {
      const response = await graphqlRequest({ query, variables: input });
      result = response[mode];
    } catch (error) {
      if (error.code === 'EMAIL_NOT_VERIFIED' && mode !== 'verifyEmail') return false;
      if (mode === 'login' && error.code === 'UNAUTHENTICATED') throw new Error('Correo o contraseña incorrectos.');
      throw error;
    }
    if (mode === 'register') return false;
    if (mode === 'verifyEmail') {
      if (result !== true) throw new Error('No pudimos verificar tu correo.');
      return 'verified';
    }
    if (!result?.token) throw new Error('No se recibió una sesión válida. Vuelve a intentarlo.');
    // La ruta protegida valida el token con me antes de dibujar el panel.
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
