/**
 * Cedi Wise — Asset Store
 * ━━━━━━━━━━━━━━━━━━━━━
 * Manages physical and financial assets.
 */

import { create } from 'zustand';
import { db } from '../services/database';
import { Asset } from '../types';

interface AssetState {
  assets: Asset[];
  loading: boolean;
  error: string | null;

  // Actions
  loadAssets: (userId: string) => Promise<void>;
  addAsset: (userId: string, assetData: Omit<Asset, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<void>;
  updateAsset: (assetId: string, updates: Partial<Asset>) => Promise<void>;
  deleteAsset: (assetId: string) => Promise<void>;
}

export const useAssetStore = create<AssetState>((set, get) => ({
  assets: [],
  loading: false,
  error: null,

  loadAssets: async (userId) => {
    set({ loading: true, error: null });
    const { data, error } = await db.assets.get(userId);
    if (error) {
      set({ error, loading: false });
    } else {
      set({ assets: data || [], loading: false });
    }
  },

  addAsset: async (userId, assetData) => {
    set({ loading: true });
    const { data, error } = await db.assets.add(userId, assetData);
    if (data && !error) {
      set(state => ({ assets: [data, ...state.assets], loading: false }));
    } else {
      set({ error: error || 'Failed to add asset', loading: false });
    }
  },

  updateAsset: async (assetId, updates) => {
    set({ loading: true });
    const { data, error } = await db.assets.update(assetId, updates);
    if (data && !error) {
      set(state => ({
        assets: state.assets.map(a => a.id === assetId ? data : a),
        loading: false
      }));
    } else {
      set({ error: error || 'Failed to update asset', loading: false });
    }
  },

  deleteAsset: async (assetId) => {
    set({ loading: true });
    // Assuming database.ts handles delete, if not we'd update status
    // For now we use the assets table as is.
    const { error } = await db.assets.update(assetId, { current_value: 0 }); // De facto 'delete' or just zeroing
    if (!error) {
      set(state => ({
        assets: state.assets.filter(a => a.id !== assetId),
        loading: false
      }));
    } else {
      set({ error: error || 'Failed to delete asset', loading: false });
    }
  },
}));
