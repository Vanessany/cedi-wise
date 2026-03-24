/**
 * Cedi Wise — useAuth Hook
 * ━━━━━━━━━━━━━━━━━━━━━━━━
 * Handles everything auth-related in one place.
 *
 * Usage:
 *   const { user, loading, isAuthenticated, signUp, signIn, signOut } = useAuth();
 *
 *   if (loading) return <SplashScreen />;
 *   if (!isAuthenticated) return <LoginScreen />;
 *   return <AppScreens />;
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { db } from '../services/database';
import type { User } from '../types/index';
import type { Session } from '@supabase/supabase-js';

// ─────────────────────────────────────────────
// FRIENDLY ERROR MESSAGES
// ─────────────────────────────────────────────
function getFriendlyError(error: string): string {
  if (error.includes('Invalid login credentials')) {
    return 'Wrong email or password. Try again chale 🙏';
  }
  if (error.includes('User already registered')) {
    return 'This email is already registered. Try logging in instead!';
  }
  if (error.includes('Email not confirmed')) {
    return 'Please check your email and confirm your account first.';
  }
  if (error.includes('Network') || error.includes('fetch')) {
    return 'No internet connection. Check your data or WiFi and try again.';
  }
  if (error.includes('Password should be at least')) {
    return 'Password must be at least 6 characters.';
  }
  if (error.includes('Unable to validate email')) {
    return 'Please enter a valid email address.';
  }
  return error;
}

// ─────────────────────────────────────────────
// HOOK
// ─────────────────────────────────────────────
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  // ── Load session on mount ──────────────────
  useEffect(() => {
    let mounted = true;

    async function initialize() {
      try {
        // Get current session from AsyncStorage
        const { data: { session: currentSession } } = await supabase.auth.getSession();

        if (!mounted) return;

        if (currentSession?.user) {
          setSession(currentSession);
          await fetchUserProfile(currentSession.user.id);
        }
      } catch (error) {
        console.warn('[useAuth] Failed to initialize session:', error);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initialize();

    // Listen for auth state changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        if (!mounted) return;

        setSession(newSession);

        if (event === 'SIGNED_IN' && newSession?.user) {
          await fetchUserProfile(newSession.user.id);
        }

        if (event === 'SIGNED_OUT') {
          setUser(null);
        }

        if (event === 'TOKEN_REFRESHED' && newSession?.user) {
          // Session refreshed — no need to re-fetch profile
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // ── Fetch user profile from database ──────
  async function fetchUserProfile(userId: string) {
    try {
      const { data, error } = await db.users.get(userId);
      if (data && !error) {
        setUser(data);
      }
    } catch (error) {
      console.warn('[useAuth] Failed to fetch user profile:', error);
    }
  }

  // ── Sign Up ────────────────────────────────
  const signUp = useCallback(async (
    email: string,
    password: string,
    name: string
  ): Promise<{ success: boolean; error: string | null; sessionActive?: boolean }> => {
    try {
      setLoading(true);

      // Create auth account
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { name: name.trim() },
        },
      });

      if (authError) {
        return { success: false, error: getFriendlyError(authError.message) };
      }

      if (!data.user) {
        return { success: false, error: 'Something went wrong. Please try again.' };
      }

      // The database trigger handle_new_user() auto-creates the users row.
      // But we update it with the name just in case.
      await db.users.update(data.user.id, {
        name: name.trim(),
        email: email.trim().toLowerCase(),
      });

      // Fetch the full profile if there is a session
      if (data.session) {
        await fetchUserProfile(data.user.id);
      }

      return { success: true, error: null, sessionActive: !!data.session };
    } catch (e: any) {
      return { success: false, error: getFriendlyError(e.message) };
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Sign In ────────────────────────────────
  const signIn = useCallback(async (
    email: string,
    password: string
  ): Promise<{ success: boolean; error: string | null }> => {
    try {
      setLoading(true);

      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (authError) {
        return { success: false, error: getFriendlyError(authError.message) };
      }

      if (data.user) {
        await fetchUserProfile(data.user.id);
      }

      return { success: true, error: null };
    } catch (e: any) {
      return { success: false, error: getFriendlyError(e.message) };
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Sign Out ───────────────────────────────
  const signOut = useCallback(async (): Promise<{ error: string | null }> => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
      setSession(null);
      return { error: null };
    } catch (e: any) {
      return { error: getFriendlyError(e.message) };
    }
  }, []);

  // ── Refresh user profile ───────────────────
  const refreshUser = useCallback(async () => {
    if (session?.user?.id) {
      await fetchUserProfile(session.user.id);
    }
  }, [session]);

  return {
    // State
    user,
    session,
    loading,
    isAuthenticated: !!session && !!user,

    // Actions
    signUp,
    signIn,
    signOut,
    refreshUser,
  };
}

export default useAuth;