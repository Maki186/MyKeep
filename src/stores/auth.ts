import { defineStore } from 'pinia';
import { supabase } from '../supabase';

interface AuthState {
  userId: string | null;
  userEmail: string | null;
  loading: boolean;
  error: string | null;
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    userId: null,
    userEmail: null,
    loading: false,
    error: null
  }),
  actions: {
    async init() {
      if (!supabase) return;
      const {
        data: { session }
      } = await supabase.auth.getSession();
      if (session?.user) {
        this.userId = session.user.id;
        this.userEmail = session.user.email ?? null;
      }
      supabase.auth.onAuthStateChange((_event, sessionChange) => {
        this.userId = sessionChange?.user?.id ?? null;
        this.userEmail = sessionChange?.user?.email ?? null;
      });
    },
    async signIn(email: string, password: string) {
      if (!supabase) {
        this.error = 'Supabase není nakonfigurovaný.';
        return;
      }
      this.loading = true;
      this.error = null;
      const { error, data } = await supabase.auth.signInWithPassword({ email, password });
      this.loading = false;
      if (error) {
        this.error = error.message;
        return;
      }
      this.userId = data.session?.user.id ?? null;
      this.userEmail = data.session?.user.email ?? null;
    },
    async signUp(email: string, password: string) {
      if (!supabase) {
        this.error = 'Supabase není nakonfigurovaný.';
        return;
      }
      this.loading = true;
      this.error = null;
      const { error } = await supabase.auth.signUp({ email, password });
      this.loading = false;
      if (error) {
        this.error = error.message;
      }
    },
    async signOut() {
      if (!supabase) {
        this.userId = null;
        this.userEmail = null;
        return;
      }
      await supabase.auth.signOut();
      this.userId = null;
      this.userEmail = null;
    }
  },
  getters: {
    isAuthenticated: (state) => !!state.userId
  }
});

