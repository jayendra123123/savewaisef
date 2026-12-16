/**
 * SaveWise AI — Premium Light Fintech Theme System
 * Primary Visual Identity: Clean White + Royal Purple + Electric Blue + Emerald Green
 */

const purplePalette = {
  primary: '#7C3AED',
  light: '#8B5CF6',
  dark: '#5B21B6',
  muted: '#FAF5FF',
  border: '#E9D5FF',
  glow: 'rgba(124, 58, 237, 0.12)'
};

const greenPalette = {
  primary: '#059669',
  light: '#10B981',
  dark: '#047857',
  muted: '#F0FDF4',
  border: '#BBF7D0',
  glow: 'rgba(5, 150, 105, 0.12)'
};

const bluePalette = {
  primary: '#2563EB',
  light: '#3B82F6',
  dark: '#1D4ED8',
  muted: '#EFF6FF',
  border: '#BFDBFE',
  glow: 'rgba(37, 99, 235, 0.12)'
};

export const Colors = {
  // Clean Light Backgrounds
  background: '#F8FAFC',            // Crisp, modern light slate background
  backgroundSecondary: '#FFFFFF',   // Pure White for panels & inputs
  surface: '#FFFFFF',               // Crisp White Card surface
  surfaceElevated: '#FFFFFF',       // Elevated Card surface with soft shadow
  surfaceBorder: '#E2E8F0',         // Soft slate 200 border
  surfaceBorderHighlight: 'rgba(124, 58, 237, 0.25)',

  // Primary Theme: Purple + Green + Blue Palettes
  purple: purplePalette,
  green: greenPalette,
  blue: bluePalette,

  // Direct string shortcuts for styles
  purpleLight: '#7C3AED',
  purpleMuted: '#FAF5FF',
  purpleBorder: '#E9D5FF',
  purpleGlow: 'rgba(124, 58, 237, 0.12)',

  greenLight: '#059669',
  greenMuted: '#F0FDF4',
  greenBorder: '#BBF7D0',
  greenGlow: 'rgba(5, 150, 105, 0.12)',

  blueLight: '#2563EB',
  blueMuted: '#EFF6FF',
  blueBorder: '#BFDBFE',
  blueGlow: 'rgba(37, 99, 235, 0.12)',

  // Semantic Shortcuts (Strings)
  primary: '#059669',               // Emerald Green (Growth, Savings, Safe)
  primaryLight: '#10B981',
  primaryDark: '#047857',
  primaryMuted: '#F0FDF4',

  secondary: '#7C3AED',             // Royal Purple (AI Coach, Goals, Intel)
  secondaryLight: '#8B5CF6',
  secondaryMuted: '#FAF5FF',

  accent: '#2563EB',                // Electric Blue (Metrics, Analysis)
  accentLight: '#3B82F6',
  accentMuted: '#EFF6FF',

  // Financial Status Indicators
  statusSafe: '#059669',
  statusNearLimit: '#D97706',
  statusOverBudget: '#DC2626',

  // Typography (Ultra-crisp dark slate on light - High Contrast for legibility)
  textPrimary: '#0F172A',           // Slate 900 - Dark charcoal for maximum readability
  textSecondary: '#334155',         // Slate 700 - High-contrast readable secondary
  textMuted: '#64748B',             // Slate 500 - Clear legible metadata (never washed out)
  textOnPrimary: '#FFFFFF',
  textOnPurple: '#FFFFFF',

  // Utility
  cardBorder: '#E2E8F0',
  divider: '#F1F5F9',
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent'
};
