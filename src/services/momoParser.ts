/**
 * Cedi Wise — MTN MoMo SMS Decoder
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * Takes any raw SMS notification from MTN Mobile Money in Ghana
 * and extracts the amount, vendor, fee, transaction type, balance,
 * and smartly suggests a category.
 *
 * Works 100% offline on both iOS and Android.
 */

export interface ParsedMomoTransaction {
  success: boolean;
  type: 'expense' | 'income';
  amount: number;
  vendor: string;
  category: string;
  categoryId: string;
  fee: number;
  balanceAfter: number | null;
  transactionId: string | null;
  reference: string | null;
  rawText: string;
  errorMessage?: string;
}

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

// Regex helpers
const IGNORE = 'i';

// Failed transactions check (Safety first — don't log failed payments!)
const FAILED_REGEX = /has failed|failed to send/i;

// Amount pattern: handles "GHS 50.00", "GHS50", "GHS 1,250.50"
const AMOUNT_REGEX = /GHS\s*(\d[\d,]*(?:\.\d{1,2})?)/i;

// Fee pattern: "Fee was GHS 0.50", "Fee charged: GHS0.50", "TRANSACTION FEE: 0.50"
const FEE_REGEX = /(?:Fee was\s+GHS\s*|Fee charged\s*:\s*GHS\s*|TRANSACTION FEE\s*:\s*)(\d[\d,]*(?:\.\d{1,2})?)/i;

// Balance pattern: "Current Balance: GHS 120.00" or "Your new balance: GHS 120.00"
const BALANCE_REGEX = /(?:Your new balance|Current Balance)\s*:?\s*GHS\s*(\d[\d,]*(?:\.\d{1,2})?)/i;

// Reversed balance pattern: "4652.89 GHS"
const BALANCE_REVERSED_REGEX = /(?:Your new balance|Current Balance)\s*:?\s*(\d[\d,]*(?:\.\d{1,2})?)\s*GHS/i;

// Transaction ID pattern: "Transaction ID: 12345678" or "Financial Transaction Id: 12345678"
const TX_ID_REGEX = /(?:Financial Transaction Id|Transaction ID)\s*:\s*(\d+)/i;

// Reference pattern: "Reference: Lunch."
const REFERENCE_REGEX = /Reference\s*:\s*([^.\n]+)/i;

/** Helper to clean and convert string amounts like "1,250.50" into numbers */
function cleanAmount(raw: string): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/,/g, '').trim();
  const val = parseFloat(cleaned);
  return isNaN(val) ? 0 : val;
}

/** Helper to clean vendor names by removing trailing words like 'completed' */
function cleanVendor(vendor: string): string {
  if (!vendor) return '';
  return vendor
    .replace(/\s+(?:has been\s+)?completed\.?$/i, '')
    .replace(/\s+successful(?:ly)?\.?$/i, '')
    .replace(/\s*Current Balance.*$/i, '')
    .replace(/\.+$/, '')
    .trim();
}

/**
 * Smart Category Guesser
 * Automatically guesses what you bought based on the shop or counterparty name.
 */
export function guessCategory(vendor: string, reference: string | null = ''): string {
  const combined = `${vendor} ${reference || ''}`.toLowerCase();

  // Food & Dining
  if (
    /kfc|papa's|papaye|chop|food|restaurant|pizza|bakery|buka|shawarma|waakye|jollof|burger|cafe|eatery|dining|kitchen|grill|barb|bistro|canteen/i.test(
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

  // Default fallback
  return 'General';
}

/**
 * Main Decoder Function
 * Pass in any MTN MoMo SMS text string and get structured transaction data back.
 */
export function parseMomoSms(body: string): ParsedMomoTransaction {
  const trimmed = (body || '').trim();

  // 1. Check if the message failed
  if (FAILED_REGEX.test(trimmed)) {
    return {
      success: false,
      type: 'expense',
      amount: 0,
      vendor: '',
      category: 'General',
      categoryId: 'other',
      fee: 0,
      balanceAfter: null,
      transactionId: null,
      reference: null,
      rawText: trimmed,
      errorMessage: 'This transaction failed — no money was deducted.',
    };
  }

  // 2. Shape Matching: identify the transaction type & vendor
  let type: 'expense' | 'income' = 'expense';
  let vendor = '';
  let amount = 0;

  // Shape 1: "Payment for GHS 45.00 to KFC completed..."
  const matchPaymentFor = trimmed.match(/Payment for\s+GHS\s*([\d,.]+)\s+to\s+(.+?)(?:\s*\.+\s*Current Balance|\s+has been|\.|$)/i);
  // Shape 2: "Payment made for GHS 50.00 to Papa's Pizza..."
  const matchPaymentMade = trimmed.match(/Payment made for\s+GHS\s*([\d,.]+)\s+to\s+(.+?)(?:\s+Current Balance|\.|$)/i);
  // Shape 3: "Your payment of GHS 10.00 to MTN Airtime has been completed..."
  const matchBillAirtime = trimmed.match(/Your payment of\s+GHS\s*([\d,.]+)\s+to\s+(.+?)\s+has been completed/i);
  // Shape 4: "Cash Out made for GHS 100.00 to Agent Name..."
  const matchCashOut = trimmed.match(/Cash Out made for\s+GHS\s*([\d,.]+)\s+to\s+([^.]+)/i);
  // Shape 5: "You have transferred GHS 20.00 to Kwame Mensah..."
  const matchTransfer = trimmed.match(/You have transferred\s+GHS\s*([\d,.]+)\s+to\s+(.+?)\s+from your mobile money/i);
  // Shape 6: "You have Paid GHS 15.00 to Starbites..."
  const matchPaid = trimmed.match(/You have Paid\s+GHS\s*([\d,.]+)\s+to\s+(.+?)\s+on your mobile money/i);
  // Shape 7 (Income): "Payment received for GHS 150.00 from Mummy..."
  const matchReceived = trimmed.match(/Payment received for\s+GHS\s*([\d,.]+)\s+from\s+(.+?)(?:\s+Current Balance|\.|$)/i);
  // Shape 8 (Income): "Cash In received for GHS 200.00 from Agent..."
  const matchCashIn = trimmed.match(/Cash In received for\s+GHS\s*([\d,.]+)\s+from\s+(.+?)(?:\s*\.+\s*Current Balance|\.|$)/i);
  // Shape 9 (Loan Repayment): "Repayment of 0.24 GHS initiated by XTRACASH for loan id..."
  const matchLoanRepay = trimmed.match(/Repayment of\s+([\d,.]+)\s*GHS\s+initiated by\s+(.+?)\s+for/i);
  // Shape 10 (Reversed currency received): "You have received 700.00 GHS from XTRACASH..."
  const matchReceivedReversed = trimmed.match(/You have received\s+([\d,.]+)\s*GHS\s+from\s+(.+?)(?:\s*\.|\s+on your|\.|$)/i);

  if (matchPaymentFor) {
    type = 'expense';
    amount = cleanAmount(matchPaymentFor[1]);
    vendor = cleanVendor(matchPaymentFor[2]);
  } else if (matchPaymentMade) {
    type = 'expense';
    amount = cleanAmount(matchPaymentMade[1]);
    vendor = cleanVendor(matchPaymentMade[2]);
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
  } else if (matchPaid) {
    type = 'expense';
    amount = cleanAmount(matchPaid[1]);
    vendor = cleanVendor(matchPaid[2]);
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
  } else {
    // Fallback: general regex scan for any GHS amount
    const genericAmountMatch = trimmed.match(AMOUNT_REGEX);
    if (genericAmountMatch) {
      amount = cleanAmount(genericAmountMatch[1]);
      vendor = 'MoMo Payment';
      type = /received|cash in|from/i.test(trimmed) ? 'income' : 'expense';
    } else {
      return {
        success: false,
        type: 'expense',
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

  // 4. Suggest category
  const category = guessCategory(vendor, reference);
  const categoryId = CATEGORY_MAP[category] || 'other';

  return {
    success: true,
    type,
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
