import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../services/database';
import { Debt } from '../types';
import { useGamificationStore } from './gamificationStore';

interface DebtState {
  debts: Debt[];
  loading: boolean;
  error: string | null;

  // Computed
  totalOwed: number;
  totalOwedToMe: number;
  netBalance: number;

  // Actions
  loadDebts: (userId: string) => Promise<void>;
  addDebt: (userId: string, debtData: { 
    type: 'i_owe' | 'owed_to_me'; 
    person_name: string; 
    amount: number; 
    reason: string; 
  }) => Promise<void>;
  updateDebt: (debtId: string, updates: Partial<Debt>) => Promise<void>;
  deleteDebt: (debtId: string) => Promise<void>;
  markPaid: (debtId: string, amount?: number) => Promise<void>;
  writeOff: (debtId: string) => Promise<void>;
}

export const useDebtStore = create<DebtState>()(
  persist(
    (set, get) => ({
      debts: [],
      loading: false,
      error: null,

      // Computed basics
      totalOwed: 0,
      totalOwedToMe: 0,
      netBalance: 0,

      loadDebts: async (userId: string) => {
        set({ loading: true, error: null });
        const { data, error } = await db.debts.get(userId);
        if (error) {
          set({ error, loading: false });
          return;
        }
        
        const debts = data || [];
        const totalOwed = debts.filter(d => d.type === 'i_owe' && d.status === 'active')
          .reduce((sum, d) => sum + (d.amount - d.amount_paid), 0);
        const totalOwedToMe = debts.filter(d => d.type === 'owed_to_me' && d.status === 'active')
          .reduce((sum, d) => sum + (d.amount - d.amount_paid), 0);

        set({
          debts,
          totalOwed,
          totalOwedToMe,
          netBalance: totalOwedToMe - totalOwed,
          loading: false
        });
      },

      addDebt: async (userId, debtData) => {
        const tempId = `temp_${Date.now()}`;
        const newDebt: Debt = {
          ...debtData,
          id: tempId,
          user_id: userId,
          amount_paid: 0,
          status: 'active',
          reminder_sent: false,
          created_at: new Date().toISOString(),
          paid_at: null
        };

        // Optimistic update
        const currentDebts = [newDebt, ...get().debts];
        set({ debts: currentDebts });
        get().loadDebts(userId); // Recalculate totals

        const { data, error } = await db.debts.add(userId, {
          ...debtData,
          amount_paid: 0,
          status: 'active',
          reminder_sent: false,
          paid_at: null
        });
        if (data && !error) {
          set({
            debts: get().debts.map(d => d.id === tempId ? data : d)
          });
        } else {
          set({ 
            error: error || 'Failed to sync debt',
            debts: get().debts.filter(d => d.id !== tempId)
          });
        }
      },

      updateDebt: async (debtId, updates) => {
        const previousDebts = get().debts;
        const updatedDebts = previousDebts.map(d => d.id === debtId ? { ...d, ...updates } : d);
        
        set({ debts: updatedDebts });
        // Recalculate locally for immediate feedback
        const totalOwed = updatedDebts.filter(d => d.type === 'i_owe' && d.status === 'active')
          .reduce((sum, d) => sum + (d.amount - d.amount_paid), 0);
        const totalOwedToMe = updatedDebts.filter(d => d.type === 'owed_to_me' && d.status === 'active')
          .reduce((sum, d) => sum + (d.amount - d.amount_paid), 0);
        set({ totalOwed, totalOwedToMe, netBalance: totalOwedToMe - totalOwed });

        const { error } = await db.debts.update(debtId, updates);
        if (error) {
          set({ error, debts: previousDebts });
        }
      },

      deleteDebt: async (debtId) => {
        const previousDebts = get().debts;
        set({ debts: previousDebts.filter(d => d.id !== debtId) });
        
        // No explicit delete in debtsDb yet, so we use update status to 'written_off' or just hide
        // Assuming we might want to actually delete from DB if repo supports it
        // Since debtsDb doesn't have delete, let's use status update
        const { error } = await db.debts.update(debtId, { status: 'written_off' });
        if (error) set({ debts: previousDebts });
      },

      markPaid: async (debtId, amount) => {
        const debt = get().debts.find(d => d.id === debtId);
        if (!debt) return;

        const newAmountPaid = amount ? (debt.amount_paid + amount) : debt.amount;
        const isFullyPaid = newAmountPaid >= debt.amount;

        await get().updateDebt(debtId, {
          amount_paid: newAmountPaid,
          status: isFullyPaid ? 'paid' : 'active',
          paid_at: isFullyPaid ? new Date().toISOString() : null
        });

        // Award XP
        if (debt.type === 'i_owe') {
          const gamification = useGamificationStore.getState();
          if (isFullyPaid) {
             await gamification.awardXP(debt.user_id, 100, 'Debt fully paid! 🕊️');
          } else {
             await gamification.awardXP(debt.user_id, 20, 'Debt payment recorded! 💸');
          }
        }
      },

      writeOff: async (debtId) => {
        await get().updateDebt(debtId, { status: 'written_off' });
      }
    }),
    {
      name: 'cedi-wise-debts',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
