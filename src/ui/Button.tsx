import { ActivityIndicator, Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme, type Theme } from '../theme';
import { Icon, type IconName } from './Icon';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'travel'
  | 'danger'
  | 'dangerOutline'
  | 'dangerGhost'
  | 'ghost';

interface Props {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  /** Für Umschalt-Buttons: wird Screenreadern als "ausgewählt" gemeldet. */
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

function variantColors(variant: ButtonVariant, { colors }: Theme) {
  switch (variant) {
    case 'primary':
      return { background: colors.primary, border: colors.primary, text: colors.onPrimary };
    case 'success':
      return { background: colors.success, border: colors.success, text: colors.onPrimary };
    case 'travel':
      return { background: colors.travel, border: colors.travel, text: colors.onPrimary };
    case 'danger':
      return { background: colors.danger, border: colors.danger, text: colors.onPrimary };
    case 'secondary':
      return { background: colors.surface, border: colors.border, text: colors.text };
    case 'dangerOutline':
      return { background: colors.surface, border: colors.dangerText, text: colors.dangerText };
    case 'dangerGhost':
      return { background: 'transparent', border: 'transparent', text: colors.dangerText };
    case 'ghost':
      return { background: 'transparent', border: 'transparent', text: colors.primaryText };
  }
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled = false,
  loading = false,
  selected,
  style,
  accessibilityLabel,
  accessibilityHint,
}: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const colors = variantColors(variant, theme);
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      hitSlop={size === 'sm' ? 6 : 0}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading, selected }}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.small : styles.medium,
        { backgroundColor: colors.background, borderColor: colors.border },
        pressed && styles.pressed,
        inactive && styles.inactive,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.text} />
      ) : icon ? (
        <Icon name={icon} size={size === 'sm' ? 16 : 19} color={colors.text} />
      ) : null}
      <Text
        style={[styles.label, size === 'sm' && styles.labelSmall, { color: colors.text }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
  },
  medium: {
    minHeight: 50,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm + 4,
  },
  small: {
    minHeight: 38,
    gap: 6,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  inactive: {
    opacity: 0.45,
  },
  label: {
    fontSize: theme.font.body,
    fontWeight: '700',
    flexShrink: 1,
  },
  labelSmall: {
    fontSize: theme.font.small,
    fontWeight: '600',
  },
}));
