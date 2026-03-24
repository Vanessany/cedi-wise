import { supabase } from '../services/supabase';
import { useBudgetStore } from '../store/budgetStore';
import { useExpenseStore } from '../store/expenseStore';
import { useUserStore } from '../store/userStore';
import { ChatMessage } from '../components/ChatBubble';

const OFFLINE_TIPS = [
  "💡 Cook at home today — save ₵15-20!",
  "💡 Take trotro instead of Bolt — save ₵10-25!",
  "💡 Check your data balance before buying more",
  "💡 Drink water instead of buying minerals — free! 😄",
  "💡 Before spending: 'Do I NEED this or WANT this?'",
  "💡 Every pesewa counts, keep pushing!",
  "💡 Remember why you started budgeting. Stay strong!",
  "💡 ₵5 saved daily is ₵150 at the end of the month!"
];

export interface UserContext {
  name: string;
  personality: string;
  dailyBudget: number;
  dailyRemaining: number;
  monthRemaining: number;
  daysRemaining: number;
  emergencyFund: number;
  totalDebt: number;
  streak: number;
  level: number;
  recentExpenses: any[];
}

export function buildUserContext(): UserContext {
  const { user } = useUserStore.getState();
  const { dailyBudget, todaySpent, monthRemaining, daysRemaining } = useBudgetStore.getState();
  const { todayExpenses } = useExpenseStore.getState();

  return {
    name: user?.name || 'Friend',
    personality: user?.personality || 'coach_esi',
    dailyBudget,
    dailyRemaining: dailyBudget - todaySpent,
    monthRemaining,
    daysRemaining,
    emergencyFund: 0, // Mock for now until full savings store
    totalDebt: 0, // Mock for now until debt store
    streak: user?.current_streak || 0,
    level: 1, // Mock
    recentExpenses: todayExpenses.slice(0, 5).map(e => ({ amount: e.amount, cat: e.category, desc: e.description }))
  };
}

export async function callAI(params: {
  messages: ChatMessage[],
  intent: string,
  userContext: UserContext
}): Promise<{ reply: string, error?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke('ai-chat', {
      body: {
        messages: params.messages.map(m => ({ role: m.role, content: m.content })),
        userContext: params.userContext,
        intent: params.intent,
        imageBase64: (params as any).imageBase64
      }
    });

    if (error) {
      console.warn('Supabase function invocation error (silenced):', error.message);
      return { reply: getOfflineTip(), error: "Connectivity issue. Using offline tips." };
    }

    if (data?.error) {
      return { reply: getOfflineTip(), error: data.error };
    }

    return { reply: data.reply || getOfflineTip() };
    
  } catch (err: any) {
    console.error('Call AI failed completely:', err);
    let errorMsg = "Could not connect to AI. Showing an offline tip instead!";
    if (err?.message?.includes('Network request failed')) {
      errorMsg = "Network connection lost. Check your internet and try again.";
    }
    return { 
      reply: getOfflineTip(), 
      error: errorMsg
    };
  }
}

export async function extractInvestmentFromImage(base64: string): Promise<{ data?: any, error?: string }> {
  try {
    const userContext = buildUserContext();
    const { data, error } = await supabase.functions.invoke('ai-chat', {
      body: {
        intent: 'extract_investment',
        userContext,
        imageBase64: base64,
        messages: [] // Not needed for OCR standalone
      }
    });

    if (error) {
       console.warn('OCR Invocation error (silenced):', error.message);
       return { error: "Scanning unavailable. Please try manual entry." };
    }
    if (data?.error) return { error: `${data.error} ${data.details || ''}` };

    // The AI returns a JSON string as the 'reply' or parsed in 'data.reply'
    // Let's attempt to parse it if it's a string
    let result = data.reply;
    if (typeof result === 'string') {
      try {
        // Find JSON block more aggressively (from first { to last })
        const startIdx = result.indexOf('{');
        const endIdx = result.lastIndexOf('}');
        
        if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
          const jsonStr = result.substring(startIdx, endIdx + 1);
          result = JSON.parse(jsonStr);
        } else {
          result = JSON.parse(result);
        }
      } catch (e) {
        console.error('Failed to parse AI OCR JSON:', e, result);
        return { error: `AI returned invalid data format: ${result.substring(0, 50)}...` };
      }
    }

    return { data: result };

  } catch (err: any) {
    console.error('OCR Extraction failed:', err);
    let errorMsg = "Failed to scan image. Please check your connection.";
    if (err?.message?.includes('Network request failed')) {
      errorMsg = "Network error. Please ensure you are online to scan receipts.";
    }
    return { error: errorMsg };
  }
}

function getOfflineTip() {
  const idx = Math.floor(Math.random() * OFFLINE_TIPS.length);
  return OFFLINE_TIPS[idx];
}
