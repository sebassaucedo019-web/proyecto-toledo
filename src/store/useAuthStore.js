import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { graphqlRequest } from '../api/graphqlClient';
import { DEACTIVATE_USER_MUTATION, LOGIN_MUTATION, ME_QUERY, REGISTER_MUTATION, UPDATE_PROFILE_MUTATION, USERS_QUERY } from '../api/operations';

export const useAuthStore = create(persist((set, get) => ({
  token: null, user: null, isLoading: false, error: null,
  clearError: () => set({ error: null }),
  login: async ({ email, password }) => {
    set({ isLoading: true, error: null });
    try { const data = await graphqlRequest({ query: LOGIN_MUTATION, variables: { input: { email: email.trim(), password } } }); set({ token: data.login.token, user: data.login.user, isLoading: false }); return data.login.user; }
    catch (error) { set({ isLoading: false, error: error.message }); throw error; }
  },
  register: async input => {
    set({ isLoading: true, error: null });
    try { const data = await graphqlRequest({ query: REGISTER_MUTATION, variables: { input: { ...input, username: input.username.trim(), email: input.email.trim(), firstName: input.firstName.trim(), lastName: input.lastName.trim(), phone: input.phone?.trim() || undefined } } }); set({ token: data.register.token, user: data.register.user, isLoading: false }); return data.register.user; }
    catch (error) { set({ isLoading: false, error: error.message }); throw error; }
  },
  fetchMe: async () => {
    const { token } = get(); if (!token) return null;
    try { const data = await graphqlRequest({ query: ME_QUERY, token }); set({ user: data.me, error: null }); return data.me; }
    catch (error) { if (error.code === 'UNAUTHENTICATED') get().logout(); set({ error: error.message }); throw error; }
  },
  updateProfile: async input => {
    const { token, user } = get();
    const data = await graphqlRequest({ query: UPDATE_PROFILE_MUTATION, token, variables: { input } });
    const updated = { ...user, profile: data.updateMyProfile };
    set({ user: updated }); return updated.profile;
  },
  fetchUsers: async () => {
    const data = await graphqlRequest({ query: USERS_QUERY, token: get().token }); return data.users;
  },
  deactivateUser: async userId => graphqlRequest({ query: DEACTIVATE_USER_MUTATION, token: get().token, variables: { userId } }),
  logout: () => set({ token: null, user: null, error: null, isLoading: false }),
}), { name: 'parksmart-auth-storage', partialize: state => ({ token: state.token, user: state.user }) }));
