import { Platform, type ViewStyle } from 'react-native';

/**
 * Zentrale Design-Tokens. Alle Farbkombinationen (Text auf Fläche) sind auf einen
 * Kontrast von mindestens 4,5:1 (WCAG AA) ausgelegt.
 */
export const theme = {
  colors: {
    background: '#FFF7F9',
    surface: '#FFFFFF',
    surfaceMuted: '#FBEEF2',
    primary: '#BF4D76',
    primaryDark: '#A93862',
    primarySoft: '#FBE4EC',
    accent: '#C9B6E4',
    text: '#33262C',
    textMuted: '#75616B',
    onPrimary: '#FFFFFF',
    border: '#F1DDE4',
    danger: '#C93B36',
    dangerSoft: '#FCE9E7',
    success: '#23805A',
    successSoft: '#E3F4EC',
    warning: '#B7791F',
    warningSoft: '#FBF0DC',
    travel: '#2A78A8',
    travelSoft: '#E3F0F8',
    overlay: 'rgba(51, 38, 44, 0.55)',
  },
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

function shadow(elevation: number, opacity: number, radius: number, offsetY: number): ViewStyle {
  return Platform.select<ViewStyle>({
    android: { elevation },
    default: {
      shadowColor: '#7A3B55',
      shadowOpacity: opacity,
      shadowRadius: radius,
      shadowOffset: { width: 0, height: offsetY },
    },
  }) as ViewStyle;
}

export const shadows = {
  card: shadow(2, 0.08, 8, 2),
  raised: shadow(6, 0.16, 14, 6),
};
