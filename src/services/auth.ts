/**
 * Cedi Wise — Auth Service
 * ━━━━━━━━━━━━━━━━━━━━━━━━
 * Handles all authentication: sign up, sign in, sign out.
 * Uses Supabase email auth (simple for students).
 *
 * Usage:
 *   import { authService } from '../services/auth';
 *   await authService.signUp({ email, password, name });
 */

import { supabase } from './supabase';

interface SignUpParams {
  email: string;
  password: string;
  name: string;
}

interface SignInParams {
  email: string;
  password: string;
}

export const authService = {

  /**
   * Create a new account.
   * Also creates a row in the users table via database trigger.
   */
  async signUp({ email, password, name }: SignUpParams) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name }, // stored in auth.users.raw_user_meta_data
        },
      });

      if (error) throw error;
      return { data, error: null };
    } catch (error: any) {
      return { data: null, error: error.message };
    }
  },

  /**
   * Sign in with email and password.
   */
  async signIn({ email, password }: SignInParams) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      return { data, error: null };
    } catch (error: any) {
      return { data: null, error: error.message };
    }
  },

  /**
   * Sign out current user.
   */
  async signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { error: null };
    } catch (error: any) {
      return { error: error.message };
    }
  },

  /**
   * Get the currently logged in user.
   * Returns null if not logged in.
   */
  async getCurrentUser() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    } catch {
      return null;
    }
  },

  /**
   * Get the current session.
   */
  async getSession() {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      return session;
    } catch {
      return null;
    }
  },

  /**
   * Listen for auth state changes.
   * Call this in your root component.
   *
   * Usage:
   *   const { data: { subscription } } = authService.onAuthStateChange((event, session) => {
   *     if (session) navigate to app
   *     else navigate to login
   *   });
   *   return () => subscription.unsubscribe();
   */
  onAuthStateChange(callback: (event: string, session: any) => void) {
    return supabase.auth.onAuthStateChange(callback);
  },
};

export default authService;