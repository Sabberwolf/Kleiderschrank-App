import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '../theme';

/** Fest am unteren Rand sitzende Aktionsleiste, die den sicheren Bereich respektiert. */
export function BottomBar({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + theme.spacing.md }]}>
      {children}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  bar: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    backgroundColor: theme.colors.background,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: theme.spacing.sm,
  },
}));
