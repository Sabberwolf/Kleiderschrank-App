import { ActivityIndicator, Text, View } from 'react-native';
import { makeStyles, useTheme } from '../theme';

export function LoadingView({ label = 'Lädt…' }: { label?: string }) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator size="large" color={theme.colors.primaryText} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background,
    gap: theme.spacing.md,
  },
  label: {
    color: theme.colors.textMuted,
    fontSize: 14,
  },
}));
