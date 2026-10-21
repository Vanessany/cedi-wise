/**
 * Cedi Wise — Vendor Category Memory Service
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * 💡 WHAT THIS SERVICE DOES:
 *  Allows students to "train" Cedi Wise on their frequent vendors.
 *  For example: if you buy waakye from "Mama Esi Enterprise", you tap
 *  "Food" once and check "Always remember for this vendor".
 *
 *  Next time you copy an SMS from Mama Esi, Cedi Wise automatically
 *  selects "Food", eliminating repetitive typing and cognitive friction!
 *
 *  Uses local device storage (AsyncStorage) — 100% private and offline.
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const VENDOR_CATEGORY_KEY = '@cediwise_vendor_categories';

/**
 * Retrieve all saved vendor -> categoryId mappings from local storage.
 */
export async function getSavedVendorCategories(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(VENDOR_CATEGORY_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    console.error('Failed to get saved vendor categories', e);
    return {};
  }
}

/**
 * Find if a vendor already has a remembered category.
 * Performs case-insensitive comparison.
 */
export async function getSavedCategoryForVendor(vendor: string): Promise<string | null> {
  if (!vendor) return null;
  const categories = await getSavedVendorCategories();
  const normalized = vendor.trim().toLowerCase();

  // 1. Exact match
  for (const [key, catId] of Object.entries(categories)) {
    if (key.trim().toLowerCase() === normalized) {
      return catId;
    }
  }

  // 2. Substring match (e.g. "AFRIAXIS" in "AFRIAXIS VENTURES")
  for (const [key, catId] of Object.entries(categories)) {
    const normKey = key.trim().toLowerCase();
    if (normKey.length >= 3 && (normalized.includes(normKey) || normKey.includes(normalized))) {
      return catId;
    }
  }

  return null;
}

/**
 * Remember a category for a vendor so future MoMo SMS alerts
 * automatically preselect this category.
 */
export async function saveVendorCategory(vendor: string, categoryId: string): Promise<void> {
  try {
    if (!vendor || !categoryId) return;
    const categories = await getSavedVendorCategories();
    categories[vendor.trim()] = categoryId;
    await AsyncStorage.setItem(VENDOR_CATEGORY_KEY, JSON.stringify(categories));
  } catch (e) {
    console.error('Failed to save vendor category', e);
  }
}
