import { Pressable, Text } from 'react-native';
import { makeStyles, shadows, useTheme } from '../theme';
import { Icon, type IconName } from './Icon';

interface Props {
  label: string;
  onPress: () => void;
  icon?: IconName;
  accessibilityLabel?: string;
}

/** Schwebender Haupt-Aktionsbutton unten rechts. */
export function Fab({ label, onPress, icon = 'add', accessibilityLabel }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
    >
      <Icon name={icon} size={24} color={theme.colors.onPrimary} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  fab: {
    position: 'absolute',
    right: theme.spacing.md,
    bottom: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 54,
    paddingLeft: theme.spacing.md,
    paddingRight: theme.spacing.lg - 4,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.primary,
    ...shadows.raised,
  },
  pressed: {
    backgroundColor: theme.colors.primaryPressed,
    transform: [{ scale: 0.97 }],
  },
  label: {
    color: theme.colors.onPrimary,
    fontSize: theme.font.body,
    fontWeight: '700',
  },
}));
