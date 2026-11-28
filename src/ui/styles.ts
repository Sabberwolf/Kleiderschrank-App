import { makeStyles, shadows } from '../theme';

/** Stile, die sich über mehrere Screens hinweg wiederholen. */
export const useUi = makeStyles((theme) => ({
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
    borderWidth: 1,
    borderColor: theme.colors.border,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.dangerSoft,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm + 2,
    marginTop: theme.spacing.md,
  },
  warningText: {
    flex: 1,
    fontSize: theme.font.small,
    fontWeight: '600',
    color: theme.colors.dangerText,
  },
  spacerTop: {
    marginTop: theme.spacing.lg,
  },
  /** Zeile aus kleinem Icon und Text, z. B. für Metadaten. */
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
}));
