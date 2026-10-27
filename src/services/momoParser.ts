/**
 * Cedi Wise — MTN MoMo SMS Decoder Engine
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * 💡 WHAT THIS FILE DOES:
 * Takes any raw SMS notification from MTN Mobile Money in Ghana
 * and extracts the amount, vendor, fee, transaction type, balance,
 * and smartly suggests a category.
 *
 * 🧠 ADHD & COLLABORATOR FRIENDLY:
 *  - Organized into 4 crystal-clear sections
 *  - Handles both SPENDING (Money Out) and RECEIVING (Money In)
 *  - Categorizes incoming money into Allowance, Windfall, Cash Deposit,
 *    Reimbursement from a friend, or Loan
 *  - 100% offline & cross-platform (iOS and Android)
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 */

// ─── SECTION 1: DATA TYPES & CONTRACTS ──────────────────────────

/**
 * Sub-types of incoming money so students don't accidentally
 * count cash deposits or loans as free spending money!
 */
export type MomoIncomeSubtype =
  | 'allowance'      // Regular pocket money from parents/family
  | 'windfall'       // Surprise gift/bonus to split into savings
  | 'reimbursement'  // A friend paying you back for lunch/trotro
  | 'cash_in'        // Physical cash deposited with a MoMo agent
  | 'loan'           // Loan disbursement (e.g. XTRACASH) to repay
  | 'other';         // Custom / other incoming money

export interface ParsedMomoTransaction {
  success: boolean;
  type: 'expense' | 'income';
  incomeSubtype: MomoIncomeSubtype | null; // Detailed incoming classification
  suggestedChannel?: 'momo' | 'cash' | 'bank'; // Auto-detected account channel (MoMo vs Bank)
  amount: number;
  vendor: string;
  category: string;     // Friendly display name (e.g. "Food")
  categoryId: string;   // Database category ID (e.g. "food_out")
  fee: number;
  balanceAfter: number | null;
  transactionId: string | null;
  reference: string | null;
  rawText: string;
  errorMessage?: string;
}

/**
 * Maps high-level guess names to Cedi Wise category IDs
 */
export const CATEGORY_MAP: Record<string, string> = {
  Food: 'food_out',
  'Airtime & Data': 'data',
  Transport: 'transport',
  Utilities: 'other',
  Shopping: 'shopping',
  'Loans & Repayments': 'debt',
  Education: 'school',
  'Giving & Tithe': 'tithe',
  General: 'other',
};

// ─── SECTION 2: SMART REGEX PATTERNS ────────────────────────────

// Failed transactions check (Safety first — don't log failed payments!)
const FAILED_REGEX = /has failed|failed to send/i;

// Amount pattern: handles "GHS 50.00", "GHS50", "GHS365.86", "GH₵ 500", "GHS 1,250.50"
const AMOUNT_REGEX = /(?:GHS|GH₵|GHC|CEDIS?)\s*(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:GHS|GH₵|GHC|CEDIS?)/i;

// Fee pattern: "Fee was GHS 0.50", "Fee charged: GHS0.50", "TRANSACTION FEE: 0.50", "TRANSACTION FEE: 0.00"
const FEE_REGEX = /(?:Fee was\s*(?:GHS|GH₵|GHC)?\s*|Fee charged\s*:\s*(?:GHS|GH₵|GHC)?\s*|TRANSACTION FEE\s*:\s*(?:GHS|GH₵|GHC)?\s*)(\d[\d,]*(?:\.\d{1,2})?)/i;

// Balance pattern: handles MoMo & Bank ("Current Balance: GHS 120.00", "..Current Balance: GHS 398.01", "Available Balance: GHS 450.00", "Bal: GHS 80.00")
const BALANCE_REGEX = /(?:Your new balance|Current Balance|Available Balance|Avail Bal|Balance|Bal)\s*:?\s*(?:GHS|GH₵|GHC)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i;

// Reversed balance pattern: "4652.89 GHS"
const BALANCE_REVERSED_REGEX = /(?:Your new balance|Current Balance)\s*:?\s*(\d[\d,]*(?:\.\d{1,2})?)\s*(?:GHS|GH₵|GHC)/i;

// Transaction ID pattern: "Transaction ID: 12345678", "Transaction Id: 92422616170", "Financial Transaction Id: 12345678"
const TX_ID_REGEX = /(?:Financial Transaction Id|Transaction ID|Transaction Id)\s*:\s*(\d+)/i;

// Reference pattern: "Reference: Lunch."
const REFERENCE_REGEX = /Reference\s*:\s*([^.\n]+)/i;

/** Helper to convert string amounts like "1,250.50" into clean numbers */
function cleanAmount(raw: string): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/,/g, '').trim();
  const val = parseFloat(cleaned);
  return isNaN(val) ? 0 : val;
}

/** Helper to clean vendor names by removing trailing sentences like 'completed' */
function cleanVendor(vendor: string): string {
  if (!vendor) return '';
  return vendor
    .replace(/\s+(?:has been\s+)?completed\.?$/i, '')
    .replace(/\s+successful(?:ly)?\.?$/i, '')
    .replace(/\s*\.{1,3}\s*Current Balance.*$/i, '')
    .replace(/\s*Fee charged.*$/i, '')
    .replace(/\s*Download the MoMo.*$/i, '')
    .replace(/\s*Transaction I[dD].*$/i, '')
    .replace(/\.+$/, '')
    .trim();
}

// ─── SECTION 3: CATEGORY & INCOME GUESSERS ──────────────────────

/**
 * Smart Category Guesser for Expenses
 * Automatically guesses what you bought based on the shop or reference keywords.
 */
export function guessCategory(vendor: string, reference: string | null = ''): string {
  const combined = `${vendor} ${reference || ''}`.toLowerCase();

  // Food & Dining
  if (
    /kfc|papa's|papaye|chop|food|restaurant|pizza|bakery|buka|shawarma|waakye|jollof|burger|cafe|eatery|dining|kitchen|grill|barb|bistro|canteen|starbites/i.test(
      combined
    )
  ) {
    return 'Food';
  }

  // Airtime, Internet & Data
  if (/airtime|bundle|data|telecel|at bundle|mtn bundle|broadband|surfline|fiber/i.test(combined)) {
    return 'Airtime & Data';
  }

  // Transport & Travel
  if (/uber|bolt|yango|driver|fuel|shell|total|goil|filling|station|petrol|diesel|ride|taxi/i.test(combined)) {
    return 'Transport';
  }

  // Utilities & Bills
  if (/ecg|water|dstv|gotv|startimes|boxoffice|power|electricity|utility|bill/i.test(combined)) {
    return 'Utilities';
  }

  // Groceries & Shopping
  if (/supermarket|mart|mall|shop|store|market|pharmacy|chemist|med|provisions|grocery/i.test(combined)) {
    return 'Shopping';
  }

  // Debt, Loans & Borrowing
  if (/loan|repay|xtracash|borrow|credit|debt/i.test(combined)) {
    return 'Loans & Repayments';
  }

  // Reference keywords (e.g. feedingnhandout, dues, tithe)
  if (/feeding|lunch|dinner|breakfast|snack/i.test(combined)) {
    return 'Food';
  }
  if (/fees|campus|hostel|book|library|exam|tuition|dues|handout|handouts|university|umat|knust|legon|ucc/i.test(combined)) {
    return 'Education';
  }
  if (/tithe|offering|giving|church/i.test(combined)) {
    return 'Giving & Tithe';
  }

  return 'General';
}

/**
 * Smart Classifier for Incoming Money
 * Answers the user's question: "What if receiving money too?"
 */
export function guessIncomeSubtype(vendor: string, reference: string | null = '', rawText: string = ''): MomoIncomeSubtype {
  const combined = `${vendor} ${reference || ''} ${rawText}`.toLowerCase();

  // 1. Cash In / Deposit from an agent (Physical cash put into wallet)
  if (/cash in|cash in received|deposit|free transaction on mtn/i.test(combined)) {
    return 'cash_in';
  }

  // 2. Loans received (e.g. XTRACASH, Fido)
  if (/xtracash|loan|fido|quickcredit|borrow/i.test(combined)) {
    return 'loan';
  }

  // 3. Reimbursement from friend (paying back shared expense)
  if (/repay|reimburse|refund|payback|pay back|debt payback|share|contribution/i.test(combined)) {
    return 'reimbursement';
  }

  // 4. Allowance / Pocket Money from parents
  if (/feeding|allowance|hostel|handout|school|tuition|mum|mummy|dad|daddy|father|mother|parents/i.test(combined)) {
    return 'allowance';
  }

  // Default fallback for unexpected gifts or earnings
  return 'windfall';
}

// ─── SECTION 4: MAIN DECODER ENGINE ─────────────────────────────

/**
 * Main Decoder Function
 * Pass in any raw MTN MoMo SMS text string and get structured transaction data back.
 */
export function parseMomoSms(body: string): ParsedMomoTransaction {
  const trimmed = (body || '').trim();

  // 1. Check if the transaction failed
  if (FAILED_REGEX.test(trimmed)) {
    return {
      success: false,
      type: 'expense',
      incomeSubtype: null,
      amount: 0,
      vendor: '',
      category: 'General',
      categoryId: 'other',
      fee: 0,
      balanceAfter: null,
      transactionId: null,
      reference: null,
      rawText: trimmed,
      errorMessage: 'This transaction failed — no money was deducted or added.',
    };
  }

  // 2. Shape Matching: identify the transaction type & vendor
  let type: 'expense' | 'income' = 'expense';
  let vendor = '';
  let amount = 0;

  // Shape 1: Payment: "Payment for GHS 45.00 to KFC", "Payment of GHS 50 to Papa's", "Payment for GHS365.86 to MoolrePay", "Payment for GHS25.50 to Bills.INV"
  const matchPayment = trimmed.match(/(?:Payment for|Payment of|Payment made for|Your payment of|You have Paid)\s*(?:GHS|GH₵|GHC)?\s*([\d,.]+)\s+to\s+(.+?)(?:\s*\.{1,3}\s*Current Balance|\s+Current Balance|\s+has been|\s+on your|\s+Fee charged|\s+Download the MoMo App|\s+Transaction I[dD]|\.\s*$|\.\s+[A-Z]|$)/i);
  // Shape 2: Transfer: "You have transferred GHS 20.00 to Kwame", "Transfer of GHS 50 to Kwame"
  const matchTransfer = trimmed.match(/(?:You have transferred|Transfer of)\s*(?:GHS|GH₵|GHC)?\s*([\d,.]+)\s+to\s+(.+?)(?:\s+from your|\s+has been|\s*\.{1,3}\s*Current Balance|\.\s*$|\.\s+[A-Z]|$)/i);
  // Shape 3: Cash Out: "Cash Out made for GHS 100.00 to Agent", "Cash out of GHS 50 to ..."
  const matchCashOut = trimmed.match(/Cash Out (?:made for|of)\s*(?:GHS|GH₵|GHC)?\s*([\d,.]+)\s+to\s+([^.]+)/i);
  // Shape 4: Bill / Airtime: "Your payment of GHS 10.00 to MTN Airtime"
  const matchBillAirtime = trimmed.match(/Your payment of\s*(?:GHS|GH₵|GHC)?\s*([\d,.]+)\s+to\s+(.+?)\s+has been completed/i);
  // Shape 5: Received: "Payment received for GHS 150.00 from Mummy", "Payment received for GHS 510.00 from JULIANA..."
  const matchReceived = trimmed.match(/(?:Payment received for|Transfer received for|Received)\s*(?:GHS|GH₵|GHC)?\s*([\d,.]+)\s+from\s+(.+?)(?:\s*\.{0,3}\s*Current Balance|\s+Current Balance|\.\s*$|\.\s+[A-Z]|$)/i);
  // Shape 6: Cash In: "Cash In received for GHS 200.00 from Agent"
  const matchCashIn = trimmed.match(/Cash In (?:received for)?\s*(?:GHS|GH₵|GHC)?\s*([\d,.]+)\s+from\s+(.+?)(?:\s*\.{1,3}\s*Current Balance|\.\s*$|\.\s+[A-Z]|$)/i);
  // Shape 7: Loan Repayment: "Repayment of 0.24 GHS initiated by XTRACASH"
  const matchLoanRepay = trimmed.match(/Repayment of\s+([\d,.]+)\s*(?:GHS|GH₵|GHC)\s+initiated by\s+(.+?)\s+for/i);
  // Shape 8: Reversed received: "You have received 700.00 GHS from XTRACASH"
  const matchReceivedReversed = trimmed.match(/You have received\s+([\d,.]+)\s*(?:GHS|GH₵|GHC)\s+from\s+(.+?)(?:\s*\.|\s+on your|\.|$)/i);
  // Shape 9: Bank Debit: "Debit Alert: GHS 50.00" / "Dr: GHS 50.00" / "debited with GHS 50.00"
  const matchBankDebit = trimmed.match(/(?:Debit Alert|Debit:|debited with|debit of|dr:)\s*(?:GHS\s*|GH₵\s*)?([\d,.]+)/i);
  // Shape 10: Bank Credit: "Credit Alert: GHS 200.00" / "Cr: GHS 200.00" / "credited with GHS 200.00"
  const matchBankCredit = trimmed.match(/(?:Credit Alert|Credit:|credited with|credit of|cr:)\s*(?:GHS\s*|GH₵\s*)?([\d,.]+)/i);
  const matchBankNarration = trimmed.match(/(?:desc|narration|details|memo|at|to)\s*:\s*([^.\n]+)/i);
  const matchBankSender = trimmed.match(/(?:from|sender|details)\s*:\s*([^.\n]+)/i);

  if (matchPayment) {
    type = 'expense';
    amount = cleanAmount(matchPayment[1]);
    vendor = cleanVendor(matchPayment[2]);
  } else if (matchBillAirtime) {
    type = 'expense';
    amount = cleanAmount(matchBillAirtime[1]);
    vendor = cleanVendor(matchBillAirtime[2]);
  } else if (matchCashOut) {
    type = 'expense';
    amount = cleanAmount(matchCashOut[1]);
    vendor = `Cash Out (${cleanVendor(matchCashOut[2])})`;
  } else if (matchTransfer) {
    type = 'expense';
    amount = cleanAmount(matchTransfer[1]);
    vendor = cleanVendor(matchTransfer[2]);
  } else if (matchReceived) {
    type = 'income';
    amount = cleanAmount(matchReceived[1]);
    vendor = cleanVendor(matchReceived[2]);
  } else if (matchCashIn) {
    type = 'income';
    amount = cleanAmount(matchCashIn[1]);
    vendor = cleanVendor(matchCashIn[2]);
  } else if (matchLoanRepay) {
    type = 'expense';
    amount = cleanAmount(matchLoanRepay[1]);
    vendor = `${cleanVendor(matchLoanRepay[2])} Loan Repayment`;
  } else if (matchReceivedReversed) {
    type = 'income';
    amount = cleanAmount(matchReceivedReversed[1]);
    vendor = cleanVendor(matchReceivedReversed[2]);
  } else if (matchBankDebit) {
    type = 'expense';
    amount = cleanAmount(matchBankDebit[1]);
    vendor = matchBankNarration ? cleanVendor(matchBankNarration[1]) : 'Bank Card / Transfer';
  } else if (matchBankCredit) {
    type = 'income';
    amount = cleanAmount(matchBankCredit[1]);
    vendor = matchBankSender ? cleanVendor(matchBankSender[1]) : 'Bank Deposit';
  } else {
    // Robust Fallback: general regex scan for any GHS amount
    const genericAmountMatch = trimmed.match(AMOUNT_REGEX);
    if (genericAmountMatch) {
      const captured = genericAmountMatch[1] || genericAmountMatch[2];
      amount = cleanAmount(captured);
      type = /received|cash in|from|credit/i.test(trimmed) ? 'income' : 'expense';
      
      const toMatch = trimmed.match(/\bto\s+([A-Za-z0-9\s&'.-]+?)(?:\s*\.|\s+has been|\s+Current Balance|\s+Fee charged|\.|$)/i);
      const fromMatch = trimmed.match(/\bfrom\s+([A-Za-z0-9\s&'.-]+?)(?:\s*\.|\s+Current Balance|\s+Fee charged|\.|$)/i);
      
      if (type === 'income' && fromMatch) {
        vendor = cleanVendor(fromMatch[1]);
      } else if (toMatch) {
        vendor = cleanVendor(toMatch[1]);
      } else {
        vendor = type === 'income' ? 'MoMo Deposit' : 'MoMo Payment';
      }
    } else {
      return {
        success: false,
        type: 'expense',
        incomeSubtype: null,
        amount: 0,
        vendor: '',
        category: 'General',
        categoryId: 'other',
        fee: 0,
        balanceAfter: null,
        transactionId: null,
        reference: null,
        rawText: trimmed,
        errorMessage: 'Could not find a valid MTN MoMo transaction in this text.',
      };
    }
  }

  // 3. Extract common secondary fields
  const feeMatch = trimmed.match(FEE_REGEX);
  const fee = feeMatch ? cleanAmount(feeMatch[1]) : 0;

  const balanceMatch = trimmed.match(BALANCE_REGEX) || trimmed.match(BALANCE_REVERSED_REGEX);
  const balanceAfter = balanceMatch ? cleanAmount(balanceMatch[1]) : null;

  const txIdMatch = trimmed.match(TX_ID_REGEX);
  const transactionId = txIdMatch ? txIdMatch[1] : null;

  const refMatch = trimmed.match(REFERENCE_REGEX);
  const reference = refMatch ? refMatch[1].trim() : null;

  // 4. Suggest category & income classification
  const category = guessCategory(vendor, reference);
  const categoryId = CATEGORY_MAP[category] || 'other';
  const incomeSubtype = type === 'income' ? guessIncomeSubtype(vendor, reference, trimmed) : null;

  // 5. Detect account channel (MoMo vs Bank)
  const isBankText = /bank|ecobank|gcb|stanbic|fidelity|gtbank|absa|calbank|zenith|uba|fbn|prudential|acct|acc\s*\*\d+|dr:|cr:|debit alert|credit alert/i.test(trimmed);
  const suggestedChannel: 'momo' | 'cash' | 'bank' = isBankText ? 'bank' : 'momo';

  return {
    success: true,
    type,
    incomeSubtype,
    suggestedChannel,
    amount,
    vendor,
    category,
    categoryId,
    fee,
    balanceAfter,
    transactionId,
    reference,
    rawText: trimmed,
  };
}
