import { createContext, createElement, useContext, type ReactNode } from 'react';
import {
  Platform,
  StyleSheet,
  useColorScheme,
  type ImageStyle,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

/**
 * Farb-Tokens nach Aufgabe statt nach Farbton. Wichtig für den Dark Mode:
 * - `primary`, `danger`, `success`, `travel` sind FÜLLFARBEN (z. B. Buttons) mit weißer Schrift.
 * - `…Text` sind Farben für Schrift und Icons direkt auf dem Hintergrund.
 * - `…Soft` sind dezent getönte Flächen.
 * Alle Schrift/Flächen-Kombinationen erreichen in beiden Modi mindestens 4,5:1 (WCAG AA).
 */
export interface ThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  primaryText: string;
  primarySoft: string;
  danger: string;
  dangerText: string;
  dangerSoft: string;
  success: string;
  successText: string;
  successSoft: string;
  travel: string;
  travelText: string;
  travelSoft: string;
  warning: string;
  warningText: string;
  warningSoft: string;
  /** Abdunklung hinter Sheets und über Fotos. */
  overlay: string;
  /** Kleine Plaketten, die direkt auf Fotos liegen. */
  imageChip: string;
  /** Kontrastfläche für kurze Hinweise (Toasts). */
  inverseSurface: string;
  inverseText: string;
  inverseAction: string;
}

const lightColors: ThemeColors = {
  background: '#FFF7F9',
  surface: '#FFFFFF',
  surfaceMuted: '#FBEEF2',
  border: '#F1DDE4',
  text: '#33262C',
  textMuted: '#75616B',
  primary: '#BF4D76',
  primaryPressed: '#A93862',
  onPrimary: '#FFFFFF',
  primaryText: '#A93862',
  primarySoft: '#FBE4EC',
  danger: '#C93B36',
  dangerText: '#B93530',
  dangerSoft: '#FCE9E7',
  success: '#23805A',
  successText: '#1E7350',
  successSoft: '#E3F4EC',
  travel: '#2A78A8',
  travelText: '#226B98',
  travelSoft: '#E3F0F8',
  warning: '#B7791F',
  warningText: '#8A5A10',
  warningSoft: '#FBF0DC',
  overlay: 'rgba(51, 38, 44, 0.55)',
  imageChip: 'rgba(255, 255, 255, 0.92)',
  inverseSurface: '#33262C',
  inverseText: '#FFFFFF',
  inverseAction: '#FFC4D8',
};

const darkColors: ThemeColors = {
  background: '#1A1317',
  surface: '#251B21',
  surfaceMuted: '#31242B',
  border: '#43323A',
  text: '#F5E9EE',
  textMuted: '#BBA7B0',
  primary: '#BF4D76',
  primaryPressed: '#A93862',
  onPrimary: '#FFFFFF',
  primaryText: '#F5A3BF',
  primarySoft: '#4A2535',
  danger: '#C93B36',
  dangerText: '#FF9A93',
  dangerSoft: '#472220',
  success: '#23805A',
  successText: '#74D6AA',
  successSoft: '#1B372B',
  travel: '#2A78A8',
  travelText: '#86C6EE',
  travelSoft: '#1B3344',
  warning: '#E0A84A',
  warningText: '#EDBE6E',
  warningSoft: '#40311A',
  overlay: 'rgba(0, 0, 0, 0.6)',
  imageChip: 'rgba(37, 27, 33, 0.9)',
  inverseSurface: '#F5E9EE',
  inverseText: '#33262C',
  inverseAction: '#A93862',
};

const shared = {
  radius: {
    sm: 10,
    md: 16,
    lg: 22,
    pill: 999,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  font: {
    caption: 12,
    small: 13,
    body: 15,
    title: 17,
    heading: 22,
  },
  /** Mindestgröße für Tippflächen (Apple HIG / Material). */
  touchTarget: 44,
};

export type Theme = typeof shared & { dark: boolean; colors: ThemeColors };

export const lightTheme: Theme = { ...shared, dark: false, colors: lightColors };
export const darkTheme: Theme = { ...shared, dark: true, colors: darkColors };

const ThemeContext = createContext<Theme>(lightTheme);

/** Wählt das Farbschema passend zur System- bzw. App-Einstellung. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const scheme = useColorScheme();
  const theme = scheme === 'dark' ? darkTheme : lightTheme;
  return createElement(ThemeContext.Provider, { value: theme }, children);
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

/**
 * Wie `StyleSheet.create`, aber abhängig vom aktiven Farbschema. Gibt einen Hook zurück;
 * die Styles werden je Schema nur einmal erzeugt.
 */
export function makeStyles<T extends NamedStyles>(factory: (theme: Theme) => T): () => T {
  const cache = new WeakMap<Theme, T>();
  return function useStyles(): T {
    const theme = useTheme();
    let styles = cache.get(theme);
    if (!styles) {
      styles = StyleSheet.create(factory(theme));
      cache.set(theme, styles);
    }
    return styles;
  };
}

function shadow(elevation: number, opacity: number, radius: number, offsetY: number): ViewStyle {
  return Platform.select<ViewStyle>({
    android: { elevation },
    default: {
      shadowColor: '#2B1420',
      shadowOpacity: opacity,
      shadowRadius: radius,
      shadowOffset: { width: 0, height: offsetY },
    },
  }) as ViewStyle;
}

export const shadows = {
  card: shadow(2, 0.1, 8, 2),
  raised: shadow(6, 0.2, 14, 6),
};
