/**
 * Cedi Wise — Theme Tokens
 * ━━━━━━━━━━━━━━━━━━━━━━━━
 * Single source of truth for app colors, spacing, and shadows.
 * Supports light and dark modes.
 */

export interface Theme {
  primary: string;
  secondary: string;
  background: string;
  card: string;
  text: string;
  textSecondary: string;
  border: string;
  error: string;
  success: string;
  shadow: {
    shadowColor: string;
    shadowOffset: { width: number; height: number };
    shadowOpacity: number;
    shadowRadius: number;
    elevation: number;
  };
}

export const LIGHT_THEME: Theme = {
  primary: '#2D8A4E',
  secondary: '#FFD54F',
  background: '#FFFFFF',
  card: '#F9FAFB',
  text: '#1A1A1A',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  error: '#EF4444',
  success: '#10B981',
  shadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
};

export const DARK_THEME: Theme = {
  primary: '#4ADE80',
  secondary: '#FBBF24',
  background: '#111827',
  card: '#1F2937',
  text: '#F9FAFB',
  textSecondary: '#9CA3AF',
  border: '#374151',
  error: '#F87171',
  success: '#34D399',
  shadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 2,
  },
};
