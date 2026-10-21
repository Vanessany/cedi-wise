/**
 * Cedi Wise — Business Store
 * ━━━━━━━━━━━━━━━━━━━━━━━━━
 * Simple Profit & Loss tracking for student businesses.
 */

import { create } from 'zustand';
import { supabase } from '../services/supabase';
import { db } from '../services/database';
import { BusinessTracker, BusinessTransaction } from '../types';

interface BusinessState {
  businesses: BusinessTracker[];
  transactions: Record<string, BusinessTransaction[]>; // businessId -> transactions
  loading: boolean;
  error: string | null;

  // Actions
  loadBusinesses: (userId: string) => Promise<void>;
  addBusiness: (userId: string, data: Omit<BusinessTracker, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  loadTransactions: (businessId: string) => Promise<void>;
  addTransaction: (userId: string, businessId: string, txData: Omit<BusinessTransaction, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  deleteBusiness: (userId: string, businessId: string) => Promise<void>;
}

export const useBusinessStore = create<BusinessState>((set, get) => ({
  businesses: [],
  transactions: {},
  loading: false,
  error: null,

  loadBusinesses: async (userId) => {
    set({ loading: true, error: null });
    const { data, error } = await db.business.get(userId);
    if (error) {
      set({ error, loading: false });
    } else {
      set({ businesses: data || [], loading: false });
    }
  },

  addBusiness: async (userId, businessData) => {
    set({ loading: true });
    const { data, error } = await db.business.add(userId, businessData);
    if (data && !error) {
      set(state => ({ businesses: [data, ...state.businesses], loading: false }));
    } else {
      set({ error: error || 'Failed to add business', loading: false });
    }
  },

  loadTransactions: async (businessId) => {
    set({ loading: true });
    const { data, error } = await db.business.getTransactions(businessId);
    if (error) {
      set({ error, loading: false });
    } else {
      set(state => ({
        transactions: { ...state.transactions, [businessId]: data || [] },
        loading: false
      }));
    }
  },

  addTransaction: async (userId: string, businessId: string, txData: Omit<BusinessTransaction, 'id' | 'user_id' | 'created_at'>) => {
    set({ loading: true });
    const { data, error } = await db.business.addTransaction(userId, txData);
    if (data && !error) {
      // Refresh transactions and potentially re-calculate business balance if needed
      await get().loadTransactions(businessId);
      // We could ideally update the business balance locally here too
    } else {
      set({ error: error || 'Failed to log transaction', loading: false });
    }
  },

  deleteBusiness: async (userId, businessId) => {
    set({ loading: true });
    try {
      const { error } = await supabase.from('businesses').delete().eq('id', businessId).eq('user_id', userId);
      if (error) throw error;
      
      set(state => ({
        businesses: state.businesses.filter(b => b.id !== businessId),
        loading: false
      }));
    } catch (e: any) {
      set({ error: e.message || 'Failed to delete business', loading: false });
    }
  },
}));
