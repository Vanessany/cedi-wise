/**
 * Cedi Wise — Open Universal Real-Time Financial Intelligence Engine
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * 100% Free, Zero-Subscription, Live Real-Time Data for Ghanaian Students:
 * 1. Live Exchange Rates (USD, EUR, GBP -> GHS via open public feed)
 * 2. Universal Open Web Search (DuckDuckGo Live Search)
 * 3. Verified Platform Grounding (Bamboo, Achieve, SLTF, GSE, MoMo)
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 */

interface CachedRates {
  usdToGhs: number;
  timestamp: number;
}

let cachedRates: CachedRates | null = null;
const CACHE_TTL_MS = 60 * 60 * 1000; // Cache rates for 1 hour

/**
 * Fetches today's live USD to GHS exchange rate from open public feed (100% free)
 */
export async function getLiveExchangeRates(): Promise<{ usdToGhs: number; lastUpdated: string }> {
  const now = Date.now();
  if (cachedRates && (now - cachedRates.timestamp) < CACHE_TTL_MS) {
    return { usdToGhs: cachedRates.usdToGhs, lastUpdated: 'Today (Cached)' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);

    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: controller.signal
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const ghsRate = data?.rates?.GHS;
      if (typeof ghsRate === 'number' && ghsRate > 0) {
        cachedRates = {
          usdToGhs: parseFloat(ghsRate.toFixed(2)),
          timestamp: now
        };
        return { usdToGhs: cachedRates.usdToGhs, lastUpdated: 'Today (Live)' };
      }
    }
  } catch (e) {
    console.warn('[realtimeData] Failed to fetch live exchange rate, using baseline:', e);
  }

  // Graceful fallback baseline if offline
  return { usdToGhs: 15.85, lastUpdated: 'Recent Baseline' };
}

/**
 * Universal Open Web Search Engine (100% Free, Zero-Subscription)
 * Searches the live internet and extracts real snippets from search engines.
 */
export async function searchOpenWeb(query: string): Promise<string | null> {
  // 1. Live Web Search via DuckDuckGo HTML (Real webpage snippets)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
      }
    });
    clearTimeout(timer);

    if (res.ok) {
      const html = await res.text();
      // Match result snippets inside <a class="result__snippet">...</a>
      const matches = html.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi);
      if (matches && matches.length > 0) {
        const cleaned = matches.slice(0, 2).map(m => {
          return m
            .replace(/class="result__snippet"[^>]*>/i, '')
            .replace(/<\/a>/i, '')
            .replace(/<[^>]+>/g, '')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/&amp;/g, '&')
            .trim();
        }).filter(t => t.length > 15);

        if (cleaned.length > 0) {
          return cleaned.join(' | ');
        }
      }
    }
  } catch (e) {
    // proceed to fallback
  }

  // 2. Fallback: DuckDuckGo Instant Answer API
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) CediWise/1.0'
      }
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (data.AbstractText && data.AbstractText.trim().length > 15) {
        return data.AbstractText.trim();
      }
      if (Array.isArray(data.RelatedTopics) && data.RelatedTopics.length > 0) {
        const first = data.RelatedTopics[0];
        if (first?.Text && first.Text.trim().length > 15) {
          return first.Text.trim();
        }
      }
    }
  } catch (e) {
    // non-blocking
  }
  return null;
}

/**
 * Checks student's message and automatically pulls live rates and facts
 * for whatever platform or financial topic they ask about.
 */
export async function getRealtimeFinancialContext(userQuery: string): Promise<string> {
  const lower = userQuery.toLowerCase();
  const contextParts: string[] = [];

  // 1. Detect if student is asking about Dollar / Foreign Exchange / Bamboo Deposit in Cedis
  const asksAboutFx = lower.includes('dollar') || lower.includes('usd') || lower.includes('exchange rate') || lower.includes('cedi to dollar') || lower.includes('bamboo');
  if (asksAboutFx) {
    const { usdToGhs, lastUpdated } = await getLiveExchangeRates();
    contextParts.push(`• Live USD to GHS Rate (${lastUpdated}): $1 = GH₵${usdToGhs}. (So a $10 deposit is approximately GH₵${(usdToGhs * 10).toFixed(2)}).`);
  }

  // 2. Comprehensive Platform Grounding Directory for Ghana
  const VERIFIED_FACTS: { trigger: string; fact: string; searchTerms: string }[] = [
    {
      trigger: 'icwealth',
      fact: 'IC Wealth (wealth.ic.africa by IC Asset Managers / IC Securities): Offers 1) IC Liquidity Fund (SEC-regulated Money Market mutual fund investing in liquid Ghanaian assets), 2) Treasury Bills (91-day, 182-day, 364-day), 3) Ghana Stock Exchange (GSE) equities (MTN Ghana, etc. via *422*400#).',
      searchTerms: 'IC Wealth Ghana IC Liquidity Fund wealth.ic.africa'
    },
    {
      trigger: 'ic wealth',
      fact: 'IC Wealth (wealth.ic.africa by IC Asset Managers / IC Securities): Offers 1) IC Liquidity Fund (SEC-regulated Money Market mutual fund investing in liquid Ghanaian assets), 2) Treasury Bills (91-day, 182-day, 364-day), 3) Ghana Stock Exchange (GSE) equities (MTN Ghana, etc. via *422*400#).',
      searchTerms: 'IC Wealth Ghana IC Liquidity Fund wealth.ic.africa'
    },
    {
      trigger: 'achieve',
      fact: 'Achieve (achieve.app) is an SEC Ghana licensed digital wealth & savings app (Petra Trust / Black Star). Products: 1) DigiSave (Money Market fund, daily compound interest ~16%-21% APR, instant MoMo/Telecel deposits & withdrawals from GH₵10-20), 2) BFree (fixed locked savings 30-360 days), 3) BGoal (custom target savings), 4) Group Goals (saving with coursemates/friends), 5) Auto-Debit savings. It is NOT an expense tracker!',
      searchTerms: 'Achieve app Ghana Digisave BFree BGoal Petra'
    },
    {
      trigger: 'databank',
      fact: 'Databank Group offers 5 SEC-regulated mutual funds: 1) MFund (Money Market Fund, liquid, daily interest), 2) BFund (Balanced Fund), 3) Epack (African equity fund for high growth), 4) ArkFund (ethical investing), 5) EdIFund Tier 1 & 2 (education investment funds).',
      searchTerms: 'Databank Ghana MFund Epack BFund EdIFund'
    },
    {
      trigger: 't-bill',
      fact: 'Government of Ghana Treasury Securities backed by Bank of Ghana: 91-Day Bills, 182-Day Bills, 364-Day Notes, and 2-5 Year Bonds (~26%-28% APR). Buy via MTN MoMo (*170# > Financial Services > Pensions & Investments) or banks with rollover options.',
      searchTerms: 'Bank of Ghana treasury bill auction interest rate'
    },
    {
      trigger: 'bamboo',
      fact: 'Bamboo (investbamboo.com) lets Ghanaians invest in global US stocks and ETFs (Apple, S&P 500). In Ghana, Bamboo requires a STRICT minimum deposit of $10 (around GH₵150-160). Local Ghanaian stocks (like MTN Ghana) are traded on the GSE, not on Bamboo.',
      searchTerms: 'Bamboo app Ghana minimum deposit US stocks rules'
    },
    {
      trigger: 'bezomoney',
      fact: 'BezoMoney (bezomoney.com) is a Ghanaian digital Susu and personal savings platform built for young people to save towards goals and build streaks with lock features.',
      searchTerms: 'BezoMoney Ghana digital susu rules'
    },
    {
      trigger: 'mtn',
      fact: 'MTN Ghana shares (MTNGH) trade on the Ghana Stock Exchange (GSE). Buy through licensed GSE brokers like IC Securities (*422*400#) or Databank. MTN Ghana pays semi-annual cash dividends directly into your MTN MoMo wallet!',
      searchTerms: 'MTN Ghana share price Ghana Stock Exchange MTNGH'
    },
    {
      trigger: 'sltf',
      fact: 'Student Loan Trust Fund (SLTF): The "No Guarantor" policy allows tertiary students in Ghana with a valid Ghana Card to apply for semester loans without a SSNIT guarantor.',
      searchTerms: 'Student Loan Trust Fund Ghana SLTF payment disbursement'
    },
    {
      trigger: 'stanbic',
      fact: 'Stanbic Investment Management (SIMS) offers Stanbic Cash Trust (liquid money market fund) and Stanbic Income Fund, starting from low minimums with mobile banking access.',
      searchTerms: 'Stanbic Cash Trust Ghana interest rate'
    },
    {
      trigger: 'fido',
      fact: 'Fido is an instant mobile loan app in Ghana. Warn students: High compounding interest; only use for real emergencies and repay quickly.',
      searchTerms: 'Fido loan interest rate Ghana rules'
    },
    {
      trigger: 'qwikloan',
      fact: 'MTN Qwikloan / XTRACASH: Instant short-term loans on MoMo. Convenient for immediate emergencies, but carries ~6.9%-12% interest for 30 days. Don\'t borrow to fund lifestyle or betting.',
      searchTerms: 'MTN Qwikloan interest rate terms Ghana'
    }
  ];

  let foundPredefined = false;
  for (const item of VERIFIED_FACTS) {
    if (lower.includes(item.trigger)) {
      foundPredefined = true;
      contextParts.push(`• Verified Grounding: ${item.fact}`);
      const liveSnippet = await searchOpenWeb(item.searchTerms);
      if (liveSnippet) {
        contextParts.push(`• Live Web Update: ${liveSnippet}`);
      }
      break;
    }
  }

  // 3. Dynamic Open Web Search for ANY query or topic (Just like ChatGPT's live search tool)
  if (!foundPredefined && userQuery.trim().length > 3) {
    const cleaned = userQuery
      .replace(/^(tell me about|what is|how does|explain|can you explain|what about|tell me more about)\s+/i, '')
      .replace(/[?!.]+$/, '')
      .trim();
    const dynamicQuery = `${cleaned} Ghana`;
    const dynamicSnippet = await searchOpenWeb(dynamicQuery);
    if (dynamicSnippet) {
      contextParts.push(`• Live Web Fact: ${dynamicSnippet}`);
    }
  }

  return contextParts.join('\n');
}
