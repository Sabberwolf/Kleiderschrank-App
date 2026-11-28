import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme } from '../theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

interface Props {
  icon: IconName;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Kompakte Variante für Leerzustände innerhalb einer Seite statt als ganze Seite. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
  style,
}: Props) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.container, compact ? styles.compact : styles.full, style]}>
      <View style={[styles.iconCircle, compact && styles.iconCircleCompact]}>
        <Icon name={icon} size={compact ? 26 : 40} color={theme.colors.primaryText} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} size={compact ? 'sm' : 'md'} style={styles.action} />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  container: {
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xl,
  },
  full: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: theme.spacing.xl,
  },
  compact: {
    paddingVertical: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  iconCircleCompact: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginBottom: theme.spacing.sm,
  },
  title: {
    fontSize: theme.font.title,
    fontWeight: '700',
    color: theme.colors.text,
    textAlign: 'center',
  },
  description: {
    marginTop: theme.spacing.xs + 2,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  action: {
    marginTop: theme.spacing.md,
  },
}));
