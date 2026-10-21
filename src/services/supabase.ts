/**
 * Cedi Wise — Supabase Client
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * Single Supabase client instance for the entire app.
 * Import this everywhere you need database access.
 *
 * Usage:
 *   import { supabase } from '../services/supabase';
 *   const { data, error } = await supabase.from('expenses').select('*');
 */

import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  'https://bckjfrbtzlhrbeynpfqy.supabase.co';

const supabaseAnonKey =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJja2pmcmJ0emxocmJleW5wZnF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQwNDE3ODQsImV4cCI6MjA4OTYxNzc4NH0.NS9eWctTu5nw63k269dQFJ91YccMR91nFSo9pUm1a9M';

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase credentials.\n' +
    'Make sure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are set.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Use AsyncStorage so session persists between app opens
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export default supabase;