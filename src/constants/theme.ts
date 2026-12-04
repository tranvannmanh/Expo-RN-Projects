/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0F0F0F',
    background: '#FFFFFF',
    backgroundElement: '#F2F2F2',
    backgroundSelected: '#E5E5E5',
    textSecondary: '#606060',
    border: '#E5E5E5',
    accent: '#FF0033',
    accentForeground: '#FFFFFF',
    badgeBackground: 'rgba(0, 0, 0, 0.82)',
    badgeText: '#FFFFFF',
    live: '#CC0000',
    success: '#1A7F37',
    playerBackground: '#000000',
  },
  dark: {
    text: '#F1F1F1',
    background: '#0F0F0F',
    backgroundElement: '#272727',
    backgroundSelected: '#3F3F3F',
    textSecondary: '#AAAAAA',
    border: '#272727',
    accent: '#FF0033',
    accentForeground: '#FFFFFF',
    badgeBackground: 'rgba(0, 0, 0, 0.85)',
    badgeText: '#FFFFFF',
    live: '#FF4E45',
    success: '#3FB950',
    playerBackground: '#000000',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  twoHalf: 12,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  full: 9999,
} as const;

export const FontSize = {
  xs: 11,
  sm: 12,
  md: 14,
  base: 15,
  lg: 18,
  xl: 20,
  xxl: 24,
} as const;

export const Motion = {
  /** Duration (ms) for theme color transitions */
  colorDuration: 250,
  /** Opacity applied to touchables while pressed */
  pressedOpacity: 0.7,
  /** Opacity applied to disabled controls */
  disabledOpacity: 0.5,
  /** Scale applied to animated buttons while pressed */
  pressedScale: 0.96,
  spring: {
    damping: 15,
    stiffness: 300,
  },
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
