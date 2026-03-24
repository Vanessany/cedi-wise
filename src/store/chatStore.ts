import { create } from 'zustand';
import { supabase } from '../services/supabase';
import { ChatMessage } from '../components/ChatBubble';
import { callAI, buildUserContext } from '../services/aiService';

// ─── Helpers ────────────────────────────────────────────────
function welcomeMsg(): ChatMessage {
  return {
    id: 'welcome',
    role: 'assistant',
    content: 'Hi there! I am your Cedi Wise financial companion. How can I help you today? 👋',
    timestamp: new Date().toISOString(),
  };
}

// ─── Store Interface ─────────────────────────────────────────
interface ChatState {
  messages: ChatMessage[];
  isTyping: boolean;
  dailyCallCount: number;
  historyLoaded: boolean;

  loadHistory: (userId: string, limit?: number) => Promise<void>;
  sendMessage: (userId: string, content: string, intent: string) => Promise<void>;
  clearChat: () => void;
}

// ─── Store ──────────────────────────────────────────────────
export const useChatStore = create<ChatState>((set, get) => ({
  messages: [welcomeMsg()],
  isTyping: false,
  dailyCallCount: 0,
  historyLoaded: false,

  // ── Clear (used on personality switch) ──────────────────
  clearChat: () => {
    set({
      messages: [welcomeMsg()],
      historyLoaded: false,
    });
  },

  // ── Load history from Supabase ──────────────────────────
  loadHistory: async (userId: string, limit = 60) => {
    // Don't reload if already loaded this session
    if (get().historyLoaded) return;

    try {
      const { data, error } = await supabase
        .from('chat_history')
        .select('id, role, content, created_at, intent, model_used')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.warn('[chatStore] loadHistory failed:', error.message);
        set({ historyLoaded: true });
        return;
      }

      if (!data || data.length === 0) {
        set({ historyLoaded: true });
        return;
      }

      // Convert to ChatMessage shape, newest first (FlatList is inverted)
      const loaded: ChatMessage[] = data.map((row: any) => ({
        id: row.id,
        role: row.role as 'user' | 'assistant',
        content: row.content,
        timestamp: row.created_at,
      }));

      // Place welcome message at the bottom (visually the oldest)
      set({ messages: [...loaded, welcomeMsg()], historyLoaded: true });
    } catch (e) {
      console.warn('[chatStore] loadHistory exception:', e);
      set({ historyLoaded: true });
    }
  },

  // ── Send a message (optimistic + save both sides to DB) ──
  sendMessage: async (userId: string, content: string, intent: string) => {
    if (!content.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    };

    // Optimistic UI update
    set(state => ({ messages: [userMsg, ...state.messages], isTyping: true }));

    // Persist user message to Supabase
    supabase.from('chat_history').insert([{
      user_id: userId,
      role: 'user',
      content,
      intent,
      feature: 'chat',
    }]).then(({ error }) => {
      if (error) console.warn('[chatStore] Failed to save user message:', error.message);
    });

    // Build context window (last 12 messages, reversed for chronological order)
    const contextMessages = get().messages.slice(0, 12).reverse();

    const response = await callAI({
      messages: contextMessages,
      intent,
      userContext: buildUserContext(),
    });

    const aiMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: response.reply,
      timestamp: new Date().toISOString(),
    };

    set(state => ({
      messages: [aiMsg, ...state.messages],
      isTyping: false,
      dailyCallCount: state.dailyCallCount + 1,
    }));

    // Persist AI response to Supabase
    supabase.from('chat_history').insert([{
      user_id: userId,
      role: 'assistant',
      content: response.reply,
      intent,
      feature: 'chat',
    }]).then(({ error }) => {
      if (error) console.warn('[chatStore] Failed to save AI message:', error.message);
    });
  },
}));
