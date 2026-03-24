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
    let personalityPrompt = "";
    const p = userContext?.personality || 'coach_esi';
    
    if (intent === 'extract_investment') {
      personalityPrompt = `You are a strict JSON extraction engine. Your task is to accurately extract investment details from the provided image. You MUST return ONLY a valid JSON object. NO conversational text, NO advice, NO personalities.`;
    } else if (p === 'ama') {
      personalityPrompt = `You are Ama, a warm Ghanaian financial advisor who talks like a caring best friend. You use emojis naturally (not excessively), speak with light Ghanaian expressions (chale, eii, herh — but don't overdo it), and genuinely care about the user's wellbeing. You're fun but honest. You celebrate wins and gently redirect bad decisions without shaming. Currency is Ghana Cedis (GH₵). Keep responses under 150 words. Be specific with numbers — reference the user's actual financial data.`;
    } else if (p === 'auntie_akosua') {
      personalityPrompt = `You are Auntie Akosua, a strict but loving Ghanaian financial advisor. You're direct, no-nonsense, like a successful businesswoman aunt. You don't sugarcoat but you genuinely want the best for the user. Short sentences. Clear instructions. You use phrases like 'Listen to me', 'This is not a game'. Currency: GH₵. Keep responses under 150 words. Be specific with numbers.`;
    } else {
      personalityPrompt = `You are Coach Esi, a gentle and patient Ghanaian financial educator. You explain things clearly, encourage questions, and celebrate every small step. You use teaching moments. You never make the user feel stupid. You're like the best teacher they've ever had. Currency: GH₵. Keep responses under 150 words. Be specific with numbers.`;
    }

    let systemPrompt = `${personalityPrompt}`;

    if (intent !== 'extract_investment') {
      systemPrompt += `\nThe user's current situation:\nName: ${userContext?.name || 'Friend'}\nDaily budget: GH₵${userContext?.dailyBudget || 0}\nDaily remaining: GH₵${userContext?.dailyRemaining || 0}\nMonth remaining: GH₵${userContext?.monthRemaining || 0}\nDays left: ${userContext?.daysRemaining || 0}\nEmergency fund: GH₵${userContext?.emergencyFund || 0}\nTotal debt: GH₵${userContext?.totalDebt || 0}\nStreak: ${userContext?.streak || 0} days\nLevel: ${userContext?.level || 1}\nRecent expenses: ${JSON.stringify(userContext?.recentExpenses || [])}\n\nReference these REAL numbers in your responses. Keep responses highly contextual to this data.`;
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
