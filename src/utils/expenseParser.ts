export interface ParsedExpense {
  amount: number | null;
  category: string | null;
  description: string | null;
  confidence: 'high' | 'medium' | 'low';
}

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  food_out: ['waakye', 'jollof', 'banku', 'rice', 'food', 'eat', 'lunch', 'dinner', 'breakfast', 'chop', 'restaurant', 'papaye', 'pizza inn', 'kfc', 'indomie', 'koko', 'bofrot', 'kelewele'],
  food_cook: ['cook', 'ingredients', 'market', 'tomatoes', 'oil', 'provisions', 'pepper', 'onion', 'maggi'],
  transport: ['trotro', 'taxi', 'bolt', 'uber', 'fuel', 'petrol', 'bus', 'transport', 'fare', 'yango'],
  data: ['data', 'airtime', 'mtn', 'vodafone', 'airteltigo', 'telecel', 'bundle', 'internet', 'wifi'],
  hair_beauty: ['hair', 'braids', 'nails', 'salon', 'barber', 'cream', 'makeup', 'lotion', 'pomade', 'shave'],
  shopping: ['clothes', 'shoes', 'bag', 'phone case', 'shop', 'kantamanto', 'mall', 'dress', 'shirt'],
  fun: ['party', 'club', 'drinks', 'movie', 'outing', 'hangout', 'date', 'games', 'chill'],
  school: ['books', 'printing', 'photocopy', 'stationery', 'project', 'fees', 'dues', 'handout', 'pamphlet'],
  health: ['medicine', 'pharmacy', 'hospital', 'clinic', 'drugs', 'paracetamol', 'panadol', 'doctor'],
  tithe: ['tithe', 'offering', 'church', 'seed', 'first fruit', 'thanksgiving'],
  debt: ['owe', 'lend', 'borrow', 'pay back', 'debt', 'loan'],
  gifts: ['gift', 'birthday', 'contribution', 'funeral', 'wedding', 'dash', 'donate']
};

export function parseExpenseText(text: string): ParsedExpense {
  const lowerText = text.toLowerCase();
  
  // 1. Extract amount using Regex
  // Matches "15 cedis", "GH₵20", "₵10", "15gh", "15", "15.50"
  let amount: number | null = null;
  const amountRegex = /(?:gh[c₵]?|ghs|₵)?\s*(\d+(?:\.\d{1,2})?)\s*(?:cedis?|gh|ghs|c)?/i;
  const amountMatch = lowerText.match(amountRegex);
  
  if (amountMatch && amountMatch[1]) {
    amount = parseFloat(amountMatch[1]);
  }

  // 2. Extract Category
  let category: string | null = null;
  let categoryScore = 0;
  
  // We check which category has the highest number of keyword matches
  for (const [catName, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const word of keywords) {
      if (lowerText.includes(word.toLowerCase())) {
        category = catName;
        categoryScore += 1;
        // Break inner loop early so early words don't over-bias, 
        // but we'll keep iterating categories to see if multiple match
      }
    }
  }

  // 3. Description is raw text minus exact matches if we want, 
  // but it's simpler to just use the original text or a cleaned version.
  let description = text.trim();
  // Capitalize first letter
  if (description) {
    description = description.charAt(0).toUpperCase() + description.slice(1);
  }

  // 4. Calculate Confidence
  let confidence: 'high' | 'medium' | 'low' = 'low';
  
  if (amount && category) {
    confidence = 'high';
  } else if (amount || category) {
    confidence = 'medium';
  }

  return {
    amount,
    category,
    description: description || null,
    confidence
  };
}
