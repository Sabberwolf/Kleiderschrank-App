import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CARE_SYMBOL_GROUPS } from '../src/data/careSymbols';
import { theme } from '../src/theme';
import { ui } from '../src/ui/styles';

export default function LaundrySymbolsScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={ui.screen}
      contentContainerStyle={[ui.formContent, { paddingBottom: insets.bottom + theme.spacing.xl }]}
    >
      <Text style={[ui.muted, styles.intro]}>
        Diese Symbole findest du auf dem Pflegeetikett deiner Kleidung – meist eingenäht an
        der Seitennaht oder im Kragen.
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
                  <Text style={styles.iconText}>{symbol.icon}</Text>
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

const styles = StyleSheet.create({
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
    gap: theme.spacing.sm + 4,
    paddingVertical: theme.spacing.sm + 4,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  iconBox: {
    width: 72,
    minHeight: 44,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  iconText: {
    fontSize: 14,
    textAlign: 'center',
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
});
