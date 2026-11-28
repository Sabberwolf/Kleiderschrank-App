import { Pressable, StyleSheet, Text } from 'react-native';
import { shadows, theme } from '../theme';

interface Props {
  label: string;
  onPress: () => void;
  icon?: string;
}

/** Schwebender Haupt-Aktionsbutton unten rechts. */
export function Fab({ label, onPress, icon = '+' }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
    >
      <Text style={styles.icon}>{icon}</Text>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: theme.spacing.md,
    bottom: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 54,
    paddingHorizontal: theme.spacing.lg - 4,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.primary,
    ...shadows.raised,
  },
  pressed: {
    backgroundColor: theme.colors.primaryDark,
    transform: [{ scale: 0.97 }],
  },
  icon: {
    color: theme.colors.onPrimary,
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 24,
  },
  label: {
    color: theme.colors.onPrimary,
    fontSize: theme.font.body,
    fontWeight: '700',
  },
});
