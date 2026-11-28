import { StyleSheet } from 'react-native';
import { shadows, theme } from '../theme';

/** Stile, die sich über mehrere Screens hinweg wiederholen. */
export const ui = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  formContent: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl * 2,
  },
  label: {
    fontSize: theme.font.small,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: theme.font.title,
    fontWeight: '700',
    color: theme.colors.text,
  },
  muted: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.textMuted,
  },
  hint: {
    fontSize: theme.font.caption,
    color: theme.colors.textMuted,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    ...shadows.card,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  gridList: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl * 3,
  },
  gridRow: {
    justifyContent: 'space-between',
  },
  gridCell: {
    width: '48%',
    marginBottom: theme.spacing.md,
  },
  warningBox: {
    backgroundColor: theme.colors.dangerSoft,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm + 2,
    marginTop: theme.spacing.md,
  },
  warningText: {
    fontSize: theme.font.small,
    fontWeight: '600',
    color: theme.colors.danger,
  },
  spacerTop: {
    marginTop: theme.spacing.lg,
  },
});
