import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CARE_SYMBOL_GROUPS } from '../src/data/careSymbols';
import { makeStyles, useTheme } from '../src/theme';
import { CareSymbol } from '../src/ui/CareSymbol';
import { useUi } from '../src/ui/styles';

export default function LaundrySymbolsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();
  return (
    <ScrollView
      style={ui.screen}
      contentContainerStyle={[ui.formContent, { paddingBottom: insets.bottom + theme.spacing.xl }]}
    >
      <Text style={[ui.muted, styles.intro]}>
        Diese Symbole findest du auf dem Pflegeetikett deiner Kleidung – meist eingenäht an
        der Seitennaht oder im Kragen. Ein Kreuz bedeutet immer: nicht erlaubt.
      </Text>
      {CARE_SYMBOL_GROUPS.map((group) => (
        <View key={group.title} style={styles.group}>
          <Text style={[ui.sectionTitle, styles.groupTitle]} accessibilityRole="header">
            {group.title}
          </Text>
          <View style={styles.card}>
            {group.symbols.map((symbol, index) => (
              <View
                key={symbol.title}
                style={[styles.row, index > 0 && styles.rowDivider]}
                accessible
                accessibilityLabel={`${symbol.title}: ${symbol.description}`}
              >
                <View style={styles.iconBox}>
                  <CareSymbol kind={symbol.kind} size={40} />
                </View>
                <View style={styles.textBox}>
                  <Text style={styles.symbolTitle}>{symbol.title}</Text>
                  <Text style={styles.symbolDescription}>{symbol.description}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles((theme) => ({
  intro: {
    marginBottom: theme.spacing.lg,
  },
  group: {
    marginBottom: theme.spacing.lg,
  },
  groupTitle: {
    marginBottom: theme.spacing.sm,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.sm + 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 4,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBox: {
    flex: 1,
  },
  symbolTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
  },
  symbolDescription: {
    fontSize: theme.font.small,
    lineHeight: 18,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
}));
