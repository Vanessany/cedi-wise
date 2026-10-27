import { supabase } from '../services/supabase';
import { useBudgetStore } from '../store/budgetStore';
import { useExpenseStore } from '../store/expenseStore';
import { useUserStore } from '../store/userStore';
import { useEmergencyStore } from '../store/emergencyStore';
import { useDebtStore } from '../store/debtStore';
import { ChatMessage } from '../components/ChatBubble';

const OFFLINE_TIPS = [
  "💡 Campus Business Tip: Never eat your seed capital! Always separate your cost from your profit before buying anything on campus.",
  "💡 Investment Tip: You can buy MTN Ghana shares on the Ghana Stock Exchange (GSE) through licensed brokers like IC Securities (*422*400#) and get cash dividends sent directly to your MoMo!",
  "💡 Wealth Tip: Apps like Bamboo in Ghana allow students to invest in global US stocks like Apple or S&P 500 with a $10 minimum deposit (~GH₵150).",
  "💡 Tough Love Reminder: Overspending three days in a row is how we run dry by the 15th. Let's protect your wallet today so you don't need emergency loans.",
  "💡 Goal Savings: If you're saving for a new phone or sneakers, save a small fixed amount every Friday right after allowance hits!",
  "💡 Debt Safety: If you took a quick micro-loan (like XTRACASH), prioritize clearing it first so interest doesn't eat into your food money.",
  "💡 Food Survival: Cooking rice and stew in the hostel saves you ₵15-25 every single day compared to buying takeout at night!"
];

export interface UserContext {
  name: string;
  personality: string;
  customAdvisorName?: string;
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
  const { balance } = useEmergencyStore.getState();
  const { debts } = useDebtStore.getState();

  const totalDebt = (debts || []).reduce((acc, d) => acc + (d.amount || 0), 0);

  return {
    name: user?.name ? user.name.split(' ')[0] : 'Friend',
    personality: user?.personality || 'coach_esi',
    customAdvisorName: user?.custom_advisor_name,
    dailyBudget,
    dailyRemaining: dailyBudget - todaySpent,
    monthRemaining,
    daysRemaining,
    emergencyFund: balance || 0,
    totalDebt,
    streak: user?.current_streak || 0,
    level: user?.current_level || 1,
    recentExpenses: todayExpenses.slice(0, 5).map(e => ({ amount: e.amount, cat: e.category, desc: e.description }))
  };
}

import { buildSystemPrompt } from './aiPrompt';
import { getOfflineSmartAdvice } from './offlineBrain';
import { getRealtimeFinancialContext } from './realtimeDataService';

const NVIDIA_API_KEY = process.env.EXPO_PUBLIC_NVIDIA_API_KEY || process.env.NVIDIA_API_KEY || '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';

// Model Registry: High-Intelligence Instruct Models (Zero Thinking-Out-Loud)
const MODELS = {
  FLAGSHIP_70B: 'meta/llama-3.3-70b-instruct',       // 70B flagship instruct (Claude/ChatGPT level, never apologizes, encyclopedic)
  BACKUP_FAST: 'minimaxai/minimax-m3.1-flash',        // High-speed fallback
  VISION_OCR: 'meta/llama-3.2-11b-vision-instruct',   // Multimodal eyes for receipts & slips
};

function selectModelForIntent(intent: string): { primary: string; fallback: string; maxTokens: number; isNemo: boolean } {
  // Llama 3.3 70B Instruct is the primary brain for all interactions
  return { primary: MODELS.FLAGSHIP_70B, fallback: MODELS.BACKUP_FAST, maxTokens: 1000, isNemo: false };
}

function cleanAIResponse(raw: string): string {
  if (!raw) return '';
  // 1. Strip standard <think>...</think> tags completely
  let cleaned = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

  // 2. Strip timid disclaimers like "with caveats since I can't browse live"
  cleaned = cleaned
    .replace(/\(?with caveats since I can't browse live\)?[:\s]*/gi, '')
    .replace(/since I can't browse live right( now)?[:\s\.]*/gi, '')
    .replace(/since I can't browse live[:\s\.]*/gi, '')
    .replace(/as an AI language model[:\s\.]*/gi, '')
    .replace(/I don't have web access or tools in this conversation\.?\s*/gi, '')
    .trim();

  // 3. Comprehensive scrubber for internal monologues and reasoning chatter
  const monologueTriggers = [
    /^the user/i,
    /^let me think/i,
    /^let me recall/i,
    /^let me be/i,
    /^i should/i,
    /^i need to/i,
    /^i don't have/i,
    /^i can't browse/i,
    /^i will structure/i,
    /^i'll structure/i,
    /^here's a thinking/i,
    /^thinking process/i,
    /^actually, i recall/i,
    /^also note:/i,
    /^but wait/i,
    /^\d+\.\s+(analyze|identify|brainstorm|drafting)/i
  ];

  const paragraphs = cleaned.split(/\n\s*\n/);
  const spoken = paragraphs.filter(p => {
    const trimmed = p.trim();
    if (!trimmed) return false;
    return !monologueTriggers.some(rgx => rgx.test(trimmed));
  });

  if (spoken.length > 0) {
    cleaned = spoken.join('\n\n').trim();
  }

  return cleaned;
}

async function callNvidiaAPI(
  model: string, 
  messages: any[], 
  maxTokens = 450, 
  timeoutMs = 18000,
  isNemo = false
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${NVIDIA_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.2,
        max_tokens: maxTokens,
      }),
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (!response.ok) {
      console.warn(`[aiService] ${model} returned HTTP ${response.status}`);
      return null;
    }

    const data = await response.json();
    const choice = data.choices?.[0];
    const content = choice?.message?.content?.trim();
    const reasoning = choice?.message?.reasoning_content?.trim();

    // Clean and validate: The user ONLY sees finished advice, never internal reasoning
    if (content) {
      const cleaned = cleanAIResponse(content);
      if (cleaned && cleaned.length > 10) {
        return cleaned;
      }
    }

    // Fallback: If output was inside reasoning, extract only the spoken advice
    if (reasoning) {
      const cleanSpoken = cleanAIResponse(reasoning);
      if (cleanSpoken && cleanSpoken.length > 10) {
        return cleanSpoken;
      }
    }

    if (choice?.text) {
      const cleanedText = cleanAIResponse(choice.text);
      if (cleanedText && cleanedText.length > 10) {
        return cleanedText;
      }
    }

    return null;
  } catch (err: any) {
    clearTimeout(timer);
    console.warn(`[aiService] ${model} request failed:`, err?.message || err);
    return null;
  }
}

export async function callAI(params: {
  messages: ChatMessage[],
  intent: string,
  userContext: UserContext,
  imageBase64?: string
}): Promise<{ reply: string, error?: string }> {
  const lastUserMsg = params.messages[params.messages.length - 1]?.content || '';

  try {
    let liveContext = '';
    try {
      liveContext = await getRealtimeFinancialContext(lastUserMsg);
    } catch {
      // non-blocking
    }

    let systemPrompt = buildSystemPrompt(params.userContext, params.intent);
    if (liveContext) {
      systemPrompt += `\n\nREAL-TIME LIVE DATA (Verified Today):\n${liveContext}\nReference these real-time facts in your answer.`;
    }
    
    const formattedMessages: any[] = [
      { role: 'system', content: systemPrompt }
    ];

    for (const m of params.messages) {
      if (m.role === 'user' || m.role === 'assistant') {
        let content = m.content;
        if (m.role === 'assistant') {
          // Clean past assistant messages so past apologies or monologue never poison new turns
          content = cleanAIResponse(content);
        }
        if (content && content.length > 0) {
          formattedMessages.push({ role: m.role, content });
        }
      }
    }

    if (params.imageBase64) {
      formattedMessages.push({
        role: 'user',
        content: [
          { type: 'text', text: 'Extract investment data from this image.' },
          { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${params.imageBase64}` } }
        ]
      });
    }

    // 1. Pick the best model for this role (Llama 3.3 70B Instruct primary)
    const { primary, fallback, maxTokens } = selectModelForIntent(params.intent);

    // 2. Try primary 70B model with full token capacity
    let reply = await callNvidiaAPI(primary, formattedMessages, maxTokens, 20000, false);

    // 3. Failover to backup model if primary fails
    if (!reply) {
      console.log(`[aiService] Primary ${primary} failed, switching to backup ${fallback}...`);
      reply = await callNvidiaAPI(fallback, formattedMessages, 600, 12000, false);
    }

    // 4. If online AI succeeds, return it!
    if (reply && reply.length > 10) {
      return { reply };
    }

    // 5. Offline Fallback: If network is down or models timed out, activate Offline Smart Brain
    const offlineReply = getOfflineSmartAdvice(params.userContext, params.intent, lastUserMsg);
    return { reply: offlineReply };

  } catch (err: any) {
    console.error('Call AI completely caught error, using offline smart brain:', err);
    const offlineReply = getOfflineSmartAdvice(params.userContext, params.intent, lastUserMsg);
    return { reply: offlineReply };
  }
}

export async function extractInvestmentFromImage(base64: string): Promise<{ data?: any, error?: string }> {
  try {
    const userContext = buildUserContext();
    const systemPrompt = buildSystemPrompt(userContext, 'extract_investment');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);

    const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${NVIDIA_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODELS.VISION_OCR,
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Extract the investment receipt details from this image into strict JSON.' },
              { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64}` } }
            ]
          }
        ],
        temperature: 0.1,
        max_tokens: 500,
      }),
      signal: controller.signal,
    });

    clearTimeout(timer);

    if (!response.ok) {
      const errText = await response.text();
      return { error: `Scanner error (${response.status}): ${errText.substring(0, 80)}` };
    }

    const data = await response.json();
    let result = data.choices?.[0]?.message?.content?.trim();
    if (!result) return { error: 'No data detected in image.' };

    const startIdx = result.indexOf('{');
    const endIdx = result.lastIndexOf('}');
    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      const jsonStr = result.substring(startIdx, endIdx + 1);
      return { data: JSON.parse(jsonStr) };
    } else {
      return { data: JSON.parse(result) };
    }

  } catch (err: any) {
    console.error('OCR Extraction failed:', err);
    return { error: 'Failed to scan image. Please try manual entry.' };
  }
}
