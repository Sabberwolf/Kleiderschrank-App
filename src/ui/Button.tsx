import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { theme } from '../theme';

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
  icon?: string;
  disabled?: boolean;
  loading?: boolean;
  /** Für Umschalt-Buttons: wird Screenreadern als "ausgewählt" gemeldet. */
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

const VARIANTS: Record<ButtonVariant, { background: string; border: string; text: string }> = {
  primary: { background: theme.colors.primary, border: theme.colors.primary, text: theme.colors.onPrimary },
  secondary: { background: theme.colors.surface, border: theme.colors.border, text: theme.colors.text },
  success: { background: theme.colors.success, border: theme.colors.success, text: theme.colors.onPrimary },
  travel: { background: theme.colors.travel, border: theme.colors.travel, text: theme.colors.onPrimary },
  danger: { background: theme.colors.danger, border: theme.colors.danger, text: theme.colors.onPrimary },
  dangerOutline: { background: theme.colors.surface, border: theme.colors.danger, text: theme.colors.danger },
  dangerGhost: { background: 'transparent', border: 'transparent', text: theme.colors.danger },
  ghost: { background: 'transparent', border: 'transparent', text: theme.colors.primary },
};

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
  const colors = VARIANTS[variant];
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
        <ActivityIndicator size="small" color={colors.text} style={styles.spinner} />
      ) : icon ? (
        <Text
          style={[
            styles.icon,
            size === 'sm' && styles.iconSmall,
            { color: colors.text },
            icon === '+' && styles.plusIcon,
          ]}
        >
          {icon}
        </Text>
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

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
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
  spinner: {
    marginRight: theme.spacing.sm,
  },
  icon: {
    fontSize: 16,
    marginRight: theme.spacing.sm,
  },
  iconSmall: {
    fontSize: 14,
    marginRight: 6,
  },
  plusIcon: {
    fontSize: 20,
    lineHeight: 22,
    fontWeight: '600',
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
});
