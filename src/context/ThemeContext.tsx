import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const COLORS = {
  primary: '#2D8A4E',
  primaryLight: '#E8F5E9',
  primaryDark: '#1B5E2F',
  secondary: '#F4C430',
  gray50: '#FAFAFA',
  gray100: '#F5F5F5',
  gray200: '#EEEEEE',
  gray400: '#BDBDBD',
  gray600: '#757575',
  black: '#1A1A1A',
  white: '#FFFFFF',
  darkBg: '#1A1A2E',
  darkCard: '#16213E',
  darkElevated: '#0F3460',
  darkText: '#E0E0E0',
  darkBorder: '#2A2A4A',
  error: '#EF4444',
  success: '#10B981',
};

export const LIGHT_THEME = {
  background: COLORS.gray50,
  card: COLORS.white,
  text: COLORS.black,
  textSecondary: COLORS.gray600,
  textTertiary: COLORS.gray400,
  border: COLORS.gray200,
  borderFocused: COLORS.primary,
  inputBackground: COLORS.gray100,
  primary: COLORS.primary,
  primaryLight: COLORS.primaryLight,
  primaryDark: COLORS.primaryDark,
  secondary: COLORS.secondary,
  shadowColor: COLORS.black,
  shadowOpacity: 0.08,
  tabBarBackground: COLORS.white,
  tabBarActive: COLORS.primary,
  tabBarInactive: COLORS.gray400,
  gray50: COLORS.gray50,
  gray100: COLORS.gray100,
  gray200: COLORS.gray200,
  gray400: COLORS.gray400,
  gray600: COLORS.gray600,
  error: COLORS.error,
  success: COLORS.success,
  isDark: false,
};

export const DARK_THEME = {
  background: COLORS.darkBg,
  card: COLORS.darkCard,
  text: COLORS.darkText,
  textSecondary: COLORS.gray400,
  textTertiary: COLORS.gray600,
  border: COLORS.darkBorder,
  borderFocused: COLORS.primary,
  inputBackground: COLORS.darkElevated,
  primary: COLORS.primary,
  primaryLight: 'rgba(45,138,78,0.15)',
  primaryDark: COLORS.primaryDark,
  secondary: COLORS.secondary,
  shadowColor: 'transparent',
  shadowOpacity: 0,
  tabBarBackground: COLORS.darkCard,
  tabBarActive: COLORS.primary,
  tabBarInactive: COLORS.gray600,
  gray50: '#1e1e2d',
  gray100: '#232333',
  gray200: '#2a2a3a',
  gray400: COLORS.gray400,
  gray600: COLORS.gray600,
  error: '#F87171',
  success: '#34D399',
  isDark: true,
};

export type Theme = typeof LIGHT_THEME;

interface ThemeContextType {
  isDark: boolean;
  colors: Theme;
  toggleTheme: () => void;
  setTheme: (dark: boolean) => void;
  followSystem: boolean;
  setFollowSystem: (follow: boolean) => void;
  isThemeLoaded: boolean;
}

const ThemeContext = createContext<ThemeContextType>({
  isDark: false,
  colors: LIGHT_THEME,
  toggleTheme: () => {},
  setTheme: () => {},
  followSystem: true,
  setFollowSystem: () => {},
  isThemeLoaded: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [isDark, setIsDark] = useState(false);
  const [followSystem, setFollowSystemState] = useState(true);
  const [isThemeLoaded, setIsThemeLoaded] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const savedTheme = await AsyncStorage.getItem('@cedi_wise_theme');
        const savedFollow = await AsyncStorage.getItem('@cedi_wise_follow_system');
        
        const follow = savedFollow === null ? true : savedFollow === 'true';
        setFollowSystemState(follow);

        if (follow) {
          setIsDark(systemColorScheme === 'dark');
        } else {
          setIsDark(savedTheme === 'dark');
        }
      } catch {
        setIsDark(false);
      } finally {
        setIsThemeLoaded(true);
      }
    }
    load();
  }, [systemColorScheme]);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      setFollowSystemState(false);
      AsyncStorage.setItem('@cedi_wise_follow_system', 'false').catch(() => {});
      AsyncStorage.setItem('@cedi_wise_theme', next ? 'dark' : 'light').catch(() => {});
      return next;
    });
  }, []);

  const setTheme = useCallback((dark: boolean) => {
    setIsDark(dark);
    setFollowSystemState(false);
    AsyncStorage.setItem('@cedi_wise_follow_system', 'false').catch(() => {});
    AsyncStorage.setItem('@cedi_wise_theme', dark ? 'dark' : 'light').catch(() => {});
  }, []);

  const setFollowSystem = useCallback((follow: boolean) => {
    setFollowSystemState(follow);
    AsyncStorage.setItem('@cedi_wise_follow_system', follow ? 'true' : 'false').catch(() => {});
    if (follow) {
      setIsDark(systemColorScheme === 'dark');
    }
  }, [systemColorScheme]);

  const colors = useMemo<Theme>(() => (isDark ? DARK_THEME : LIGHT_THEME), [isDark]);

  const value = useMemo(() => ({ 
    isDark, 
    colors, 
    toggleTheme, 
    setTheme, 
    followSystem, 
    setFollowSystem, 
    isThemeLoaded 
  }), [isDark, colors, toggleTheme, setTheme, followSystem, setFollowSystem, isThemeLoaded]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextType {
  return useContext(ThemeContext);
}

export default ThemeContext;