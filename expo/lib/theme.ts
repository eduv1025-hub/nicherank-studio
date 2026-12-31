import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#ffffff",
    foreground: "#0e0e12",
    card: "#f4f4f6",
    cardForeground: "#0e0e12",
    primary: "#d8103c",
    primaryForeground: "#ffffff",
    secondary: "#ededf0",
    secondaryForeground: "#0e0e12",
    muted: "#ededf0",
    mutedForeground: "#5e5e68",
    destructive: "#c4001a",
    destructiveForeground: "#ffffff",
    border: "#e4e4e8",
    input: "#efeff2",
  },
  dark: {
    background: "#0c0c10",
    foreground: "#f5f5f7",
    card: "#17171c",
    cardForeground: "#f5f5f7",
    primary: "#ff5c7a",
    primaryForeground: "#1a060c",
    secondary: "#22222a",
    secondaryForeground: "#f5f5f7",
    muted: "#22222a",
    mutedForeground: "#a0a0ac",
    destructive: "#ff5a4f",
    destructiveForeground: "#000000",
    border: "#2a2a33",
    input: "#1e1e25",
  },
} as const;

// The condensed chart numerals: positions and scores are set in it, words in the system face.
export const numeral = "BigShoulders";

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
