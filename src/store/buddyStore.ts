import { create } from 'zustand';
import { supabase } from '../services/supabase';
import { useUserStore } from './userStore';

export interface Buddy {
  id: string;
  name: string;
  current_streak: number;
  current_level: number;
  level_title?: string;
  monthly_grade: string;
  badge_count: number;
  last_active: string;
}

interface BuddyConnection {
  id: string;
  buddy: Buddy;
  status: 'pending' | 'active';
  is_initiator: boolean;
}

interface BuddyState {
  connections: BuddyConnection[];
  activeBuddy: BuddyConnection | null;
  loading: boolean;
  error: string | null;

  loadConnections: (userId: string) => Promise<void>;
  createBuddyCode: (userId: string) => string;
  connectWithBuddy: (userId: string, code: string) => Promise<void>;
  acceptBuddy: (connectionId: string) => Promise<void>;
  rejectBuddy: (connectionId: string) => Promise<void>;
  removeBuddy: (connectionId: string) => Promise<void>;
  sendNudge: (buddyId: string) => Promise<void>;
}

export const useBuddyStore = create<BuddyState>((set, get) => ({
  connections: [],
  activeBuddy: null,
  loading: false,
  error: null,

  loadConnections: async (userId: string) => {
    set({ loading: true, error: null });
    try {
      // In a real database, we'd join with the users table to get buddy metadata
      // We'll perform a query to the 'buddies' table
      const { data, error } = await supabase
        .from('buddies')
        .select(`
          id,
          initiator_id,
          receiver_id,
          status,
          initiator:initiator_id(id, name, current_streak, current_level, current_xp),
          receiver:receiver_id(id, name, current_streak, current_level, current_xp)
        `)
        .or(`initiator_id.eq.${userId},receiver_id.eq.${userId}`);

      if (error) throw error;

      const connections: BuddyConnection[] = (data || []).map((conn: any) => {
        const isInitiator = conn.initiator_id === userId;
        const buddyData = isInitiator ? conn.receiver : conn.initiator;
        
        return {
          id: conn.id,
          status: conn.status,
          is_initiator: isInitiator,
          buddy: {
            id: buddyData.id,
            name: buddyData.name,
            current_streak: buddyData.current_streak || 0,
            current_level: buddyData.current_level || 1,
            monthly_grade: 'A', // Should be fetched from another join or calculated
            badge_count: 0, // Should be fetched from another join
            last_active: new Date().toISOString(),
          }
        };
      });

      set({ 
        connections, 
        activeBuddy: connections.find(c => c.status === 'active') || null,
        loading: false 
      });
    } catch (e: any) {
      set({ loading: false, error: e.message });
    }
  },

  createBuddyCode: (userId: string) => {
    // Return first 6 chars of UUID or similar
    return userId.substring(0, 6).toUpperCase();
  },

  connectWithBuddy: async (userId: string, code: string) => {
    set({ loading: true, error: null });
    try {
      // 1. Find user by "code" (which is first 6 chars of id)
      // This is slightly inefficient for a large DB, but for this app it works
      const { data: targetUsers, error: searchError } = await supabase
        .from('users')
        .select('id, name')
        .ilike('id', `${code}%`)
        .limit(1);

      if (searchError || !targetUsers || targetUsers.length === 0) {
        throw new Error('Buddy not found. Check the code!');
      }

      const buddyId = targetUsers[0].id;
      if (buddyId === userId) throw new Error("You can't be your own buddy!");

      // 2. Create connection
      const { error: insertError } = await supabase
        .from('buddies')
        .insert([{
          initiator_id: userId,
          receiver_id: buddyId,
          status: 'pending'
        }]);

      if (insertError) throw insertError;
      
      await get().loadConnections(userId);
    } catch (e: any) {
      set({ loading: false, error: e.message });
    }
  },

  acceptBuddy: async (connectionId: string) => {
    const userId = useUserStore.getState().user?.id;
    if (!userId) return;

    await supabase.from('buddies').update({ status: 'active' }).eq('id', connectionId);
    await get().loadConnections(userId);
  },

  rejectBuddy: async (connectionId: string) => {
    const userId = useUserStore.getState().user?.id;
    if (!userId) return;

    await supabase.from('buddies').delete().eq('id', connectionId);
    await get().loadConnections(userId);
  },

  removeBuddy: async (connectionId: string) => {
    const userId = useUserStore.getState().user?.id;
    if (!userId) return;

    await supabase.from('buddies').delete().eq('id', connectionId);
    set({ activeBuddy: null, connections: get().connections.filter(c => c.id !== connectionId) });
  },

  sendNudge: async (buddyId: string) => {
    // Send a real-time notification via Supabase (if implemented) or just a table insert
    // For this app, we'll assume there's a nudges table
    await supabase.from('nudges').insert([{
      sender_id: useUserStore.getState().user?.id,
      receiver_id: buddyId,
      message: 'Logged your expenses today?'
    }]);
  }
}));
