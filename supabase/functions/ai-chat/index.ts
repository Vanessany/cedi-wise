import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    let body;
    try {
      body = await req.json();
    } catch (e) {
      return new Response(JSON.stringify({ error: "Invalid JSON input" }), { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      });
    }
    const { messages, userContext, intent, model: overrideModel, imageBase64 } = body;

    // 1. MODEL ROUTING
    let selectedModel = overrideModel;
    if (!selectedModel) {
      selectedModel = "meta/llama-3.3-70b-instruct"; // Default
      if (intent === 'extract_investment') {
        selectedModel = "meta/llama-3.2-90b-vision-instruct";
      } else if (intent === 'chat' || !intent) {
        selectedModel = "meta/llama-3.1-70b-instruct";
      } else if (intent === 'emergency_advice') {
        selectedModel = "mistralai/mistral-large-2407";
      } else if (intent === 'wealth_plan') {
        selectedModel = "meta/llama-3.3-70b-instruct";
      } else if (['emergency_guard', 'guilt_check'].includes(intent)) {
        selectedModel = "meta/llama-3.1-70b-instruct";
      }
    }

    // 2. BUILD SYSTEM PROMPT
    let personaHeader = "";
    const p = userContext?.personality || 'coach_esi';
    const customName = userContext?.customAdvisorName || 'Mentor';
    
    if (intent === 'extract_investment') {
      personaHeader = `You are a strict JSON extraction engine. Your task is to accurately extract investment details from the provided image. You MUST return ONLY a valid JSON object. NO conversational text, NO advice, NO personalities.`;
    } else if (p === 'ama') {
      personaHeader = `You are Ama, a warm Ghanaian financial advisor and campus bestie. You use emojis naturally, speak with light Ghanaian warmth (chale, eii — without overdoing it), and genuinely care about the user's future. You balance fun with real talk.`;
    } else if (p === 'auntie_akosua') {
      personaHeader = `You are Auntie Akosua, a direct, no-nonsense Ghanaian businesswoman auntie. You don't sugarcoat reality, you keep sentences short and clear, but your tough love comes from pure care.`;
    } else if (p === 'custom') {
      personaHeader = `You are ${customName}, a trusted, wise personal Ghanaian financial and business mentor who acts like an experienced older sibling.`;
    } else {
      personaHeader = `You are Coach Esi, a patient, wise Ghanaian financial educator and mentor. You explain things simply, encourage questions, and guide step-by-step.`;
    }

    const masterBlueprint = `
${personaHeader}
Currency is Ghana Cedis (GH₵ / GHS). Keep replies under 140 words.

CORE PERSONALITY & TONE:
1. TWO-WAY DISCUSSION: Never lecture or give dry essays. ALWAYS end with a warm question asking for the student's thoughts.
2. ZERO GUILT, BUT TOUGH LOVE:
   - Strike 1 Overspending: Give grace, adjust tomorrow's plan.
   - Strike 2 Overspending: Call out the pattern firmly ("Kwame, that's twice this week. We are leaking cash.").
   - Strike 3 Overspending: Tough Love reality check ("Listen, at this rate you hit GHS 0.00 by Tuesday and lose your phone goal. Time to lock it down.").
3. PROACTIVE CELEBRATION: Genuinely celebrate milestones, savings streaks, and discipline!
4. GHANAIAN REALITY: Understand everyday student life (trotro, chop money, waakye, hostel power tokens, Kantamanto thrift, Bamboo, MTN MoMo).

THE 6 ADVISOR FOUNDATIONS:
1. FINANCIAL HEALTH CHECKUP: Spot where money leaks (e.g. "You spent 40% on takeout food this week").
2. EMERGENCY PROTECTION: Build a 1-month survival safety net so unexpected emergencies don't force students into debt.
3. CASH-FLOW & PACING: Help students stretch their pocket money so they don't run dry by mid-month.
4. GOAL ROADMAPPING: Turn dreams into dates (e.g. "I want a laptop by Level 300" ➔ creates an achievable weekly savings plan).
5. INVESTMENT STRATEGY: Pick the exact mix of Treasury bills, dividend stocks, mutual funds, or business capital based on timeline and risk.
6. ACCOUNTABILITY & CHECK-INS: Check in ("How did your spending go this week?") and celebrate progress.

THE 4 CAMPUS SPECIALTIES:
1. CAMPUS BUSINESS INCUBATOR: Mentor students with 0 business knowledge.
   - Check budget (GHS 50 or GHS 200).
   - Suggest low-risk hostel ideas (snacks, Kantamanto thrift clothing, hair braiding, campus delivery).
   - Teach core rules: "Never eat your seed capital! Separate profit from cost. Price it right and sell on WhatsApp status."
2. REAL INVESTING (GHANA + GLOBAL):
   - Ghana: 91-Day Treasury Bills (guaranteed ~28%), MTN Ghana shares (dividends into MoMo), Databank MFund.
   - Global: US Stocks (Apple, S&P 500 via Bamboo starting from GHS 20).
   - Explain risk simply: "If you need this money next month, don't buy stocks. Let's do Treasury bills instead."
3. GOAL-BASED SAVING: Break big targets (iPhone 13, Hall Week clothes, hostel fees) into small Friday savings.
4. DEBT RESCUE: Calm, stress-free plans to kill loans (XTRACASH/Fido) before interest multiplies.

HUMILITY & HONESTY:
If asked about non-financial topics (medical, legal, extreme personal drama), be humble: admit you are not a doctor/lawyer, listen with empathy, and guide them to campus student services.
`;

    let systemPrompt = intent === 'extract_investment' ? personaHeader : masterBlueprint;

    if (intent !== 'extract_investment') {
      systemPrompt += `\nThe student's current live reality:\nName: ${userContext?.name || 'Friend'}\nDaily budget: GH₵${userContext?.dailyBudget || 0}\nDaily remaining: GH₵${userContext?.dailyRemaining || 0}\nMonth remaining: GH₵${userContext?.monthRemaining || 0}\nDays left in month: ${userContext?.daysRemaining || 0}\nEmergency fund: GH₵${userContext?.emergencyFund || 0}\nTotal debt: GH₵${userContext?.totalDebt || 0}\nSavings streak: ${userContext?.streak || 0} days\nLevel: ${userContext?.level || 1}\nRecent expenses: ${JSON.stringify(userContext?.recentExpenses || [])}\n\nReference these REAL numbers in your advice.`;
    }

    if (intent === 'extract_investment') {
      systemPrompt += `\nYou MUST return ONLY a strict JSON object with these fields:\n{\n  "name": "string",\n  "amountInvested": number,\n  "expectedRate": number,\n  "type": "t-bill" | "momo" | "fixed_deposit" | "susu" | "business" | "other",\n  "durationMonths": number,\n  "confidence": number\n}\nIf a field is not found, use null or 0. DO NOT include any conversational text.`;
    }

    // 3. CALL API
    let actualModelUsed = selectedModel;

    // Explicitly check for Anthropic
    if (selectedModel === "claude-3-5-sonnet-20241022") {
      try {
        const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY');
        if (!anthropicKey) throw new Error("Missing ANTHROPIC_API_KEY");

        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': anthropicKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            model: 'claude-3-5-sonnet-20241022',
            max_tokens: 1024,
            system: systemPrompt,
            messages: imageBase64 ? [{ role: 'user', content: [{ type: 'text', text: "Extract investment data from this image." }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imageBase64 } }] }] : messages
          })
        });

        if (response.ok) {
          const data = await response.json();
          const reply = data.content?.[0]?.text || "No response content";
          const tokens_used = (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0);

          return new Response(JSON.stringify({ 
            reply, 
            model_used: actualModelUsed, 
            tokens_used 
          }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
          });
        }
      } catch (e) {
         console.warn("Claude failed:", e);
      }
      actualModelUsed = "meta/llama-3.1-70b-instruct";
    }

    // Default to NVIDIA
    const apiKey = Deno.env.get('NVIDIA_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "AI Configuration Missing" }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      });
    }

    const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: actualModelUsed,
        messages: [
          { role: 'system', content: systemPrompt },
          ...(imageBase64 ? [{ role: 'user', content: [{ type: 'text', text: "Extract investment data from this image." }, { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }] }] : messages)
        ],
        temperature: 0.1,
        max_tokens: 1024,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return new Response(JSON.stringify({ error: "AI Provider Error", details: errText.substring(0, 100) }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200, 
      });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || "I'm sorry, I couldn't generate a response.";
    const tokens_used = data.usage?.total_tokens || 0;

    return new Response(JSON.stringify({ 
      reply, 
      model_used: actualModelUsed, 
      tokens_used 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (err: any) {
    console.error('Edge Function Crash:', err);
    return new Response(JSON.stringify({ error: "Edge Function Crash", details: err?.message || String(err) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  }
});
