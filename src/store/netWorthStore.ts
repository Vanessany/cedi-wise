/**
 * Cedi Wise — Net Worth Store
 * ━━━━━━━━━━━━━━━━━━━━━━━━━
 * Manages the high-level wealth snapshot.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../services/database';
import { NetWorthSnapshot } from '../types';
import { calculateNetWorth, NetWorthResult } from '../utils/netWorthCalculator';

interface NetWorthState {
  cashBalances: { momo: number; bank: number; cash: number };
  snapshots: NetWorthSnapshot[];
  currentNetWorth: NetWorthResult | null;
  loading: boolean;
  error: string | null;

  // Actions
  setCashBalance: (key: keyof NetWorthState['cashBalances'], amount: number) => void;
  loadHistory: (userId: string) => Promise<void>;
  takeSnapshot: (userId: string, data: NetWorthResult) => Promise<void>;
  updateCurrentNetWorth: (data: NetWorthResult) => void;
}

export const useNetWorthStore = create<NetWorthState>()(
  persist(
    (set, get) => ({
      cashBalances: { momo: 0, bank: 0, cash: 0 },
      snapshots: [],
      currentNetWorth: null,
      loading: false,
      error: null,

      setCashBalance: (key, amount) => {
        set(state => ({
          cashBalances: { ...state.cashBalances, [key]: amount }
        }));
      },

      loadHistory: async (userId) => {
        set({ loading: true, error: null });
        const { data, error } = await db.netWorth.getHistory(userId);
        if (error) {
          set({ error, loading: false });
        } else {
          set({ snapshots: data || [], loading: false });
        }
      },

      takeSnapshot: async (userId, data) => {
        set({ loading: true });
        const now = new Date();
        const snapshotDate = now.toISOString().split('T')[0];
        const snapshot: Omit<NetWorthSnapshot, 'id' | 'user_id' | 'created_at'> = {
          snapshot_date: snapshotDate,
          total_cash: data.totalCash,
          total_investments: data.totalInvestments,
          total_emergency_fund: data.totalEmergencyFund,
          total_physical_assets: data.totalPhysicalAssets,
          total_business_assets: data.totalBusinessAssets,
          total_assets: data.totalAssets,
          total_debts: data.totalLiabilities,
          net_worth: data.netWorth,
          change_from_last: null, // Calculated by backend or on load
          change_percentage: null,
        };

        const { data: saved, error } = await db.netWorth.save(userId, snapshot);
        if (saved && !error) {
          const currentSnapshots = get().snapshots;
          // Replace if same date, otherwise prepend
          const filtered = currentSnapshots.filter(s => s.snapshot_date !== snapshotDate);
          set({ snapshots: [saved, ...filtered], loading: false });
        } else {
          set({ error: error || 'Failed to save snapshot', loading: false });
        }
      },

      updateCurrentNetWorth: (data) => set({ currentNetWorth: data }),
    }),
    {
      name: 'cedi-wise-net-worth',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
