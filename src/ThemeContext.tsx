/**
 * Cedi Wise — Theme Context
 * ━━━━━━━━━━━━━━━━━━━━━━━━━
 * Provides dark/light mode to the entire app.
 *
 * How it works:
 * 1. On first load → reads saved preference from AsyncStorage
 * 2. If no saved pref → defaults to light mode
 * 3. User can toggle via settings (toggleTheme)
 * 4. Every screen uses useTheme() to get current colors
 *
 * Usage in any component:
 *   const { isDark, colors, toggleTheme } = useTheme();
 *   <View style={{ backgroundColor: colors.background }}>
 *
 * Never hardcode '#FFFFFF' — always use colors.card or colors.background.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DARK_THEME, LIGHT_THEME, type Theme } from './constants/theme';

// ─────────────────────────────────────────────
// STORAGE KEY
// ─────────────────────────────────────────────

const THEME_STORAGE_KEY = '@cedi_wise_theme_mode';

// ─────────────────────────────────────────────
// CONTEXT TYPE
// ─────────────────────────────────────────────

interface ThemeContextType {
  /** Is dark mode currently active? */
  isDark: boolean;

  /**
   * The full color/shadow theme object.
   * Use this for ALL styling — never hardcode colors.
   *
   * @example
   * style={{ backgroundColor: colors.card, color: colors.text }}
   */
  colors: Theme;

  /** Toggle between light and dark mode. Persists to AsyncStorage. */
  toggleTheme: () => void;

  /**
   * Set theme explicitly (e.g. "follow system setting" toggle).
   * @param dark - true = dark mode, false = light mode
   */
  setTheme: (dark: boolean) => void;

  /**
   * Whether the theme preference has been loaded from storage.
   * Show a splash screen until this is true to avoid flash.
   */
  isThemeLoaded: boolean;
}

// ─────────────────────────────────────────────
// CONTEXT + DEFAULT
// ─────────────────────────────────────────────

/**
 * Default context value (used if someone forgets to add ThemeProvider).
 * Defaults to light mode so the app doesn't break.
 */
const ThemeContext = createContext<ThemeContextType>({
  isDark: false,
  colors: LIGHT_THEME,
  toggleTheme: () => {},
  setTheme: () => {},
  isThemeLoaded: false,
});

// ─────────────────────────────────────────────
// PROVIDER COMPONENT
// ─────────────────────────────────────────────

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const systemColorScheme = useColorScheme(); // 'dark' | 'light' | null
  const [isDark, setIsDark] = useState(false);
  const [isThemeLoaded, setIsThemeLoaded] = useState(false);

  // ── Load saved preference on mount ──────────
  useEffect(() => {
    loadThemePreference();
  }, []);

  /**
   * Load theme from AsyncStorage.
   * Falls back to system preference, then light mode.
   */
  async function loadThemePreference() {
    try {
      const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);

      if (saved !== null) {
        // User has a saved preference — respect it
        setIsDark(saved === 'dark');
      } else {
        // No saved preference — follow system setting
        setIsDark(systemColorScheme === 'dark');
      }
    } catch (error) {
      // AsyncStorage failed (rare). Fall back to light mode.
      console.warn('[ThemeContext] Failed to load theme preference:', error);
      setIsDark(false);
    } finally {
      setIsThemeLoaded(true);
    }
  }

  /**
   * Save theme preference to AsyncStorage.
   * Called whenever theme changes.
   */
  async function saveThemePreference(dark: boolean) {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light');
    } catch (error) {
      // Non-critical — user will just lose preference on next app open
      console.warn('[ThemeContext] Failed to save theme preference:', error);
    }
  }

  /**
   * Toggle dark/light mode and persist the choice.
   * Wrapped in useCallback to avoid unnecessary re-renders.
   */
  const toggleTheme = useCallback(() => {
    setIsDark((current) => {
      const next = !current;
      saveThemePreference(next);
      return next;
    });
  }, []);

  /**
   * Set theme explicitly.
   * Used when user picks "Always Dark", "Always Light", or "Follow System".
   */
  const setTheme = useCallback((dark: boolean) => {
    setIsDark(dark);
    saveThemePreference(dark);
  }, []);

  /**
   * Memoized colors object.
   * Only recomputes when isDark changes — avoids re-renders on every update.
   */
  const colors = useMemo<Theme>(
    () => (isDark ? DARK_THEME : LIGHT_THEME),
    [isDark]
  );

  /**
   * Memoized context value.
   * Only changes when isDark or isThemeLoaded changes.
   */
  const contextValue = useMemo<ThemeContextType>(
    () => ({
      isDark,
      colors,
      toggleTheme,
      setTheme,
      isThemeLoaded,
    }),
    [isDark, colors, toggleTheme, setTheme, isThemeLoaded]
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

// ─────────────────────────────────────────────
// HOOK
// ─────────────────────────────────────────────

/**
 * useTheme — access dark/light mode anywhere in the app.
 *
 * @example
 * function MyCard() {
 *   const { colors, isDark } = useTheme();
 *
 *   return (
 *     <View style={{
 *       backgroundColor: colors.card,
 *       borderRadius: 16,
 *       padding: 16,
 *     }}>
 *       <Text style={{ color: colors.text }}>Hello!</Text>
 *     </View>
 *   );
 * }
 *
 * @throws Error if used outside <ThemeProvider>
 */
export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      '[useTheme] Must be used inside <ThemeProvider>.\n' +
      'Make sure ThemeProvider wraps your app in App.tsx.'
    );
  }

  return context;
}

export default ThemeContext;