/**
 * Cedi Wise — Theme Constants
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * Single source of truth for ALL visual design tokens.
 * Every color, spacing, radius, font size, and shadow lives here.
 * 
 * Rule: NEVER hardcode a color anywhere else in the app.
 * Always import from this file.
 * 
 * Built for Ghanaian university students — warm, modern, trustworthy.
 */

// ─────────────────────────────────────────────
// RAW COLOR PALETTE
// ─────────────────────────────────────────────

export const COLORS = {
  // ── Brand Colors ──────────────────────────
  /** Primary green — money, growth, positive actions, CTAs */
  primary: '#2D8A4E',
  /** Lighter green background — subtle highlights */
  primaryLight: '#E8F5E9',
  /** Darker green — pressed states, gradient end */
  primaryDark: '#1B5E2F',

  /** Gold — Ghana flag, achievements, celebrations */
  secondary: '#F4C430',
  /** Light gold background — badge backgrounds */
  secondaryLight: '#FFF8E1',
  /** Darker gold — pressed states */
  secondaryDark: '#D4A017',

  // ── Semantic Colors ────────────────────────
  /** Red — overspending warnings, danger. Use sparingly! */
  danger: '#E74C3C',
  /** Light red background — danger highlights */
  dangerLight: '#FDEDEC',
  /** Dark red — pressed danger state */
  dangerDark: '#C0392B',

  /** Blue — goals met, informational, success states */
  success: '#3498DB',
  /** Light blue background */
  successLight: '#EBF5FB',
  /** Dark blue — pressed state */
  successDark: '#2980B9',

  /** Warning orange — medium alerts, caution */
  warning: '#F39C12',
  /** Light warning background */
  warningLight: '#FEF9E7',

  // ── Neutral Grays ─────────────────────────
  white: '#FFFFFF',
  black: '#1A1A1A',

  gray: {
    50: '#FAFAFA',   // Page backgrounds
    100: '#F5F5F5',  // Input backgrounds
    200: '#EEEEEE',  // Dividers, borders
    300: '#E0E0E0',  // Disabled borders
    400: '#BDBDBD',  // Placeholder text
    500: '#9E9E9E',  // Secondary icons
    600: '#757575',  // Secondary text
    700: '#616161',  // Body text (dark)
    800: '#424242',  // Strong text
    900: '#212121',  // Headings (light mode)
  },

  // ── Dark Mode Specific ─────────────────────
  /** Main dark background — deep navy, not pure black */
  darkBg: '#1A1A2E',
  /** Card background in dark mode */
  darkCard: '#16213E',
  /** Elevated surface in dark mode (modals, dropdowns) */
  darkElevated: '#0F3460',
  /** Text color in dark mode */
  darkText: '#E0E0E0',
  /** Secondary text in dark mode */
  darkTextSecondary: '#9E9E9E',
  /** Border color in dark mode */
  darkBorder: '#2A2A4A',

  // ── Transparent / Overlay ─────────────────
  /** Semi-transparent black for overlays */
  overlay: 'rgba(0,0,0,0.5)',
  /** Light overlay for skeleton loading */
  skeletonBase: 'rgba(0,0,0,0.06)',
  skeletonHighlight: 'rgba(255,255,255,0.8)',
  /** Transparent */
  transparent: 'transparent',
} as const;

// ─────────────────────────────────────────────
// THEME TOKENS (what components actually use)
// ─────────────────────────────────────────────

/**
 * Light theme — the default.
 * Warm, clean, bright. Feels trustworthy and modern.
 */
export const LIGHT_THEME = {
  // Surface colors
  background: COLORS.gray[50],
  backgroundSecondary: COLORS.white,
  card: COLORS.white,
  cardElevated: COLORS.white,

  // Text colors
  text: COLORS.black,
  textSecondary: COLORS.gray[600],
  textTertiary: COLORS.gray[400],
  textInverted: COLORS.white,

  // Interactive elements
  border: COLORS.gray[200],
  borderFocused: COLORS.primary,
  inputBackground: COLORS.gray[100],
  divider: COLORS.gray[200],

  // Status
  primary: COLORS.primary,
  primaryLight: COLORS.primaryLight,
  primaryDark: COLORS.primaryDark,
  secondary: COLORS.secondary,
  secondaryLight: COLORS.secondaryLight,
  danger: COLORS.danger,
  dangerLight: COLORS.dangerLight,
  success: COLORS.success,
  successLight: COLORS.successLight,
  warning: COLORS.warning,
  warningLight: COLORS.warningLight,

  // Tab bar
  tabBarBackground: COLORS.white,
  tabBarActive: COLORS.primary,
  tabBarInactive: COLORS.gray[400],

  // Shadows visible on light backgrounds
  shadowColor: COLORS.black,
  shadowOpacity: 0.08,
  shadowRadius: 8,
  elevation: 3,

  isDark: false,
} as const;

/**
 * Dark theme — full dark mode.
 * Deep navy backgrounds. Readable. Easy on eyes at night.
 */
export const DARK_THEME = {
  // Surface colors
  background: COLORS.darkBg,
  backgroundSecondary: COLORS.darkCard,
  card: COLORS.darkCard,
  cardElevated: COLORS.darkElevated,

  // Text colors
  text: COLORS.darkText,
  textSecondary: COLORS.gray[400],
  textTertiary: COLORS.gray[600],
  textInverted: COLORS.black,

  // Interactive elements
  border: COLORS.darkBorder,
  borderFocused: COLORS.primary,
  inputBackground: COLORS.darkElevated,
  divider: COLORS.darkBorder,

  // Status (same brand colors, both modes)
  primary: COLORS.primary,
  primaryLight: 'rgba(45, 138, 78, 0.15)',   // Dimmed for dark bg
  primaryDark: COLORS.primaryDark,
  secondary: COLORS.secondary,
  secondaryLight: 'rgba(244, 196, 48, 0.15)', // Dimmed for dark bg
  danger: COLORS.danger,
  dangerLight: 'rgba(231, 76, 60, 0.15)',     // Dimmed for dark bg
  success: COLORS.success,
  successLight: 'rgba(52, 152, 219, 0.15)',   // Dimmed for dark bg
  warning: COLORS.warning,
  warningLight: 'rgba(243, 156, 18, 0.15)',   // Dimmed for dark bg

  // Tab bar
  tabBarBackground: COLORS.darkCard,
  tabBarActive: COLORS.primary,
  tabBarInactive: COLORS.gray[600],

  // Shadows are invisible on dark — elevation still needed for z-ordering
  shadowColor: COLORS.black,
  shadowOpacity: 0,
  shadowRadius: 0,
  elevation: 0,

  isDark: true,
} as const;

// Export a union type for the theme object
export type Theme = typeof LIGHT_THEME;

// ─────────────────────────────────────────────
// SPACING SCALE
// ─────────────────────────────────────────────
/**
 * Always use multiples of 4 for spacing.
 * Never use random numbers like padding: 7 or margin: 13.
 * 
 * Usage: style={{ padding: SPACING.lg, marginBottom: SPACING.sm }}
 */
export const SPACING = {
  xs: 4,   // Tiny gaps between inline elements
  sm: 8,   // Small gaps, icon padding
  md: 12,  // Medium gaps, inner card padding
  lg: 16,  // Standard screen padding (MOST COMMON)
  xl: 20,  // Section spacing
  xxl: 24, // Large section spacing
  xxxl: 32, // Hero section padding
  huge: 48, // Full-screen hero padding
} as const;

// ─────────────────────────────────────────────
// BORDER RADIUS SCALE
// ─────────────────────────────────────────────
/**
 * Consistent rounding across the app.
 * Modern = generously rounded. Never sharp corners.
 */
export const RADIUS = {
  sm: 8,   // Small elements: tags, chips
  md: 12,  // Buttons, inputs
  lg: 16,  // Cards (MOST COMMON for cards)
  xl: 20,  // Large cards, modals
  pill: 100, // Fully rounded: badges, progress bars, avatar
} as const;

// ─────────────────────────────────────────────
// TYPOGRAPHY SCALE
// ─────────────────────────────────────────────
/**
 * Clear hierarchy helps users scan screens instantly.
 * 
 * hero    → The ONE big number (daily budget: GH₵42.00)
 * title   → Screen titles
 * heading → Section headers
 * body    → Regular content
 * caption → Labels, metadata
 */
export const FONT_SIZES = {
  xs: 10,    // Tiny labels, legal text
  sm: 12,    // Captions, metadata, timestamps
  body: 14,  // Standard body text (MOST COMMON)
  md: 16,    // Slightly larger body, card text
  lg: 18,    // Sub-headings
  xl: 20,    // Section headings
  xxl: 24,   // Card hero numbers (like total savings)
  title: 28, // Screen title (e.g. "Your Budget")
  hero: 36,  // Page hero (e.g. main balance)
  mega: 42,  // THE daily budget number — impossible to miss
} as const;

export const FONT_WEIGHTS = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  heavy: '800' as const,
} as const;

export const LINE_HEIGHTS = {
  tight: 1.2,   // Headings — compact
  normal: 1.5,  // Body text — readable
  loose: 1.8,   // Long-form content — breathable
} as const;

// ─────────────────────────────────────────────
// SHADOW STYLES
// ─────────────────────────────────────────────
/**
 * Two shadow presets: light and dark.
 * Spread these on card StyleSheet objects.
 * 
 * Usage:
 *   style={[styles.card, SHADOWS.light]}
 */
export const SHADOWS = {
  /** Standard card shadow — light mode */
  light: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  /** Elevated shadow — modals, FABs */
  lightStrong: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  /** No shadow in dark mode — cards defined by bg color */
  dark: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  /** Colored shadow for primary CTA buttons */
  primaryGlow: {
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  /** Gold glow for achievement badges */
  goldGlow: {
    shadowColor: COLORS.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
} as const;

// ─────────────────────────────────────────────
// GRADIENT PRESETS
// ─────────────────────────────────────────────
/**
 * For use with expo-linear-gradient.
 * Usage: <LinearGradient colors={GRADIENTS.primary} />
 */
export const GRADIENTS = {
  /** Main green gradient — hero sections, header backgrounds */
  primary: [COLORS.primary, COLORS.primaryDark] as [string, string],
  /** Gold gradient — achievement celebrations */
  gold: [COLORS.secondary, COLORS.secondaryDark] as [string, string],
  /** Danger gradient — survival mode, overspending */
  danger: [COLORS.danger, COLORS.dangerDark] as [string, string],
  /** Success gradient — goals met, level up */
  success: [COLORS.success, COLORS.successDark] as [string, string],
  /** Dark gradient — dark mode hero sections */
  dark: [COLORS.darkCard, COLORS.darkBg] as [string, string],
  /** Ghana flag inspired — special celebrations */
  ghana: [COLORS.danger, COLORS.secondary, COLORS.primary] as [string, string, string],
} as const;

// ─────────────────────────────────────────────
// ANIMATION DURATIONS
// ─────────────────────────────────────────────
export const ANIMATION = {
  fast: 150,    // Button press states
  normal: 250,  // Most transitions
  slow: 400,    // Page transitions, number counting
  celebration: 600, // Lottie trigger delay
} as const;

// ─────────────────────────────────────────────
// LAYOUT CONSTANTS
// ─────────────────────────────────────────────
export const LAYOUT = {
  /** Standard horizontal padding on all screens */
  screenPadding: SPACING.lg,
  /** Bottom tab bar height */
  tabBarHeight: 60,
  /** Standard button height — minimum touch target */
  buttonHeight: 48,
  /** Input field height */
  inputHeight: 48,
  /** Card gap in lists */
  cardGap: 12,
  /** Max content width (for tablets) */
  maxWidth: 428,
} as const;