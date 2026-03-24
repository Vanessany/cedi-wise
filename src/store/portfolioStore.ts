import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';
import { PortfolioItem, InvestmentType, calculatePortfolioValue, calculateAllocation, calculateReturns, PortfolioSummary, AllocationData } from '../utils/portfolioAnalyzer';
import { useGamificationStore } from './gamificationStore';

interface PortfolioState {
  items: PortfolioItem[];
  loading: boolean;
  
  // Computed values
  summary: PortfolioSummary;
  allocation: AllocationData[];
  marketRates: Record<string, number>;
  marketWatch: {
    voo: { price: number; change: number };
    jnj: { price: number; change: number };
    gseIndex: number;
    lastUpdated: string | null;
  };

  // Actions
  loadPortfolio: (userId: string) => Promise<void>;
  addItem: (userId: string, itemData: Omit<PortfolioItem, 'id' | 'userId' | 'createdAt' | 'status'>) => Promise<void>;
  updateItemStatus: (userId: string, itemId: string, newStatus: 'active' | 'matured' | 'withdrawn') => Promise<void>;
  deleteItem: (userId: string, itemId: string) => Promise<void>;
  fetchMarketRates: () => Promise<void>;
}

const defaultSummary: PortfolioSummary = {
  totalInvested: 0,
  currentValue: 0,
  totalReturns: 0,
  percentageReturn: 0,
  monthlyGrowthAmount: 0,
};

export const usePortfolioStore = create<PortfolioState>()(
  persist(
    (set, get) => ({
  items: [],
  loading: false,
  summary: defaultSummary,
  allocation: [],
  marketRates: {
    't-bill': 28.5,
    'momo': 20.0,
    'fixed_deposit': 22.0,
    'susu': 0,
    'business': 15.0,
    'Databank Epack': 21.5,
    'Databank ArkFund': 18.2,
    'Databank BFund': 16.5,
    'Databank EdIFund T2': 15.8,
    'Databank MFund II': 25.1
  },
  marketWatch: {
    voo: { price: 492.5, change: 0.12 },
    jnj: { price: 158.4, change: -0.05 },
    gseIndex: 3245.12,
    lastUpdated: 'Restored from cache'
  },

  loadPortfolio: async (userId: string) => {
    set({ loading: true });
    try {
      // Create table implicitly if using Supabase standard, or assume it exists
      const { data, error } = await supabase
        .from('investments')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (data && data.length > 0) {
        // Map snake_case to camelCase
        const mappedItems: PortfolioItem[] = data.map(dbItem => ({
          id: dbItem.id,
          userId: dbItem.user_id,
          type: dbItem.type as InvestmentType,
          name: dbItem.name,
          amountInvested: dbItem.amount_invested,
          expectedRate: dbItem.expected_rate,
          startDate: dbItem.start_date,
          maturityDate: dbItem.maturity_date,
          isAutoReinvest: dbItem.is_auto_reinvest,
          status: dbItem.status as any,
          notes: dbItem.notes,
          createdAt: dbItem.created_at,
        }));

        set({
          items: mappedItems,
          summary: calculatePortfolioValue(mappedItems),
          allocation: calculateAllocation(mappedItems),
          loading: false,
        });
      } else {
        // Table is empty or error: preserve local (persisted) items!
        // This stops existing local investments from disappearing on reload.
        set({ loading: false });
      }
    } catch (err) {
      console.warn('Sync failed, using local backup:', err);
      set({ loading: false });
    }
  },

  addItem: async (userId: string, itemData) => {
    // 1. Optimistic UI update for instant feedback
    const tempId = `temp_${Date.now()}`;
    const optimisticItem: PortfolioItem = {
      id: tempId,
      userId,
      type: itemData.type,
      name: itemData.name,
      amountInvested: itemData.amountInvested,
      expectedRate: itemData.expectedRate,
      startDate: itemData.startDate,
      maturityDate: itemData.maturityDate,
      isAutoReinvest: itemData.isAutoReinvest,
      status: 'active',
      notes: itemData.notes,
      createdAt: new Date().toISOString(),
    };

    const newItems = [optimisticItem, ...get().items];
    set({ 
      items: newItems,
      summary: calculatePortfolioValue(newItems),
      allocation: calculateAllocation(newItems),
    });

    // 2. Background DB Sync
    const dbItem = {
      user_id: userId,
      type: itemData.type,
      name: itemData.name,
      amount_invested: itemData.amountInvested,
      expected_rate: itemData.expectedRate,
      start_date: itemData.startDate,
      maturity_date: itemData.maturityDate,
      is_auto_reinvest: itemData.isAutoReinvest,
      status: 'active',
      notes: itemData.notes,
    };

    try {
      const { data, error } = await supabase.from('investments').insert([dbItem]).select().single();
      
      if (data) {
        // Swap temp ID for real DB ID silently
        const updatedItems = get().items.map(i => i.id === tempId ? { ...i, id: data.id, createdAt: data.created_at } : i);
        set({ items: updatedItems });
      } else if (error) {
        console.warn('Invest save err:', error);
        // We keep the optimistic item in memory anyway so the app isn't annoying, but normally you'd roll back here.
      }
    } catch (e) {
      console.warn('Invest save crash:', e);
    }

    // Award XP
    await useGamificationStore.getState().awardXP(userId, 50, 'New investment added! 🚀');
  },

  updateItemStatus: async (userId: string, itemId: string, newStatus) => {
    set({ loading: true });
    try {
      await supabase.from('investments').update({ status: newStatus }).eq('id', itemId).eq('user_id', userId);
      
      const newItems = get().items.map(i => i.id === itemId ? { ...i, status: newStatus } : i);
      set({ 
        items: newItems,
        summary: calculatePortfolioValue(newItems),
        allocation: calculateAllocation(newItems),
        loading: false
      });

      // Award XP for maturity
      if (newStatus === 'matured') {
        await useGamificationStore.getState().awardXP(userId, 30, 'Investment matured! 🎊');
      }
    } catch {
      set({ loading: false });
    }
  },

  deleteItem: async (userId: string, itemId: string) => {
    // 1. Optimistic UI update
    const previousItems = get().items;
    const newItems = previousItems.filter(i => i.id !== itemId);
    
    set({ 
      items: newItems,
      summary: calculatePortfolioValue(newItems),
      allocation: calculateAllocation(newItems),
    });

    // 2. DB Sync
    try {
      await supabase.from('investments').delete().eq('id', itemId).eq('user_id', userId);
    } catch (e) {
      console.warn('Invest delete err:', e);
      // Rollback if needed
    }
  },

  fetchMarketRates: async () => {
    console.log("🔄 Syncing market data from finance-api...");
    set({ loading: true });
    try {
      const { data, error } = await supabase.functions.invoke('finance-api');
      
      if (data && !error) {
        console.log("✅ Market data received:", Object.keys(data.gh_funds || {}).length, "funds found.");
        const fr = data.gh_funds || {};
        set(state => ({
          marketRates: {
            ...state.marketRates,
            't-bill': data.gh_stocks?.t_bill || state.marketRates['t-bill'],
            'epack': fr['Databank Epack'] || state.marketRates.epack,
            'arkfund': fr['Databank ArkFund'] || state.marketRates.arkfund,
            'bfund': fr['Databank BFund'] || state.marketRates.bfund,
            'edifundt2': fr['Databank EdIFund T2'] || state.marketRates.edifundt2,
            'mfund2': fr['Databank MFund II'] || state.marketRates.mfund2,
            ...fr // Safely merge all descriptive names as well
          },
          marketWatch: {
            voo: (data.us_stocks?.VOO?.price > 0) ? data.us_stocks.VOO : state.marketWatch.voo,
            jnj: (data.us_stocks?.JNJ?.price > 0) ? data.us_stocks.JNJ : state.marketWatch.jnj,
            gseIndex: (data.gh_stocks?.index > 0) ? data.gh_stocks.index : state.marketWatch.gseIndex,
            lastUpdated: new Date().toLocaleTimeString()
          },
          loading: false
        }));
      } else {
        console.warn("❌ Sync failed or returned no data:", error);
        // Silent fail - use existing cached data
        set({ loading: false });
      }
    } catch (err) {
      console.warn("⚠️ Sync crashed:", err);
      // Background sync fail is ok, keep previous data
      set({ loading: false });
    }
  }
}),
    {
      name: 'cedi-wise-portfolio-v3',
      storage: createJSONStorage(() => AsyncStorage),
      version: 3,
    }
  )
);
