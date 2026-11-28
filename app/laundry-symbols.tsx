import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CARE_SYMBOL_GROUPS } from '../src/data/careSymbols';
import { theme } from '../src/theme';

export default function LaundrySymbolsScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.intro}>
        Diese Symbole findest du auf dem Pflegeetikett deiner Kleidung – meist eingenäht an
        der Seitennaht oder im Kragen.
      </Text>
      {CARE_SYMBOL_GROUPS.map((group) => (
        <View key={group.title} style={styles.group}>
          <Text style={styles.groupTitle}>{group.title}</Text>
          {group.symbols.map((symbol) => (
            <View key={symbol.title} style={styles.row}>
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
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  intro: {
    fontSize: 13,
    color: theme.colors.textMuted,
    lineHeight: 19,
    marginBottom: theme.spacing.lg,
  },
  group: {
    marginBottom: theme.spacing.lg,
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.sm,
    alignItems: 'center',
  },
  iconBox: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 15,
    textAlign: 'center',
  },
  textBox: {
    flex: 1,
  },
  symbolTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.text,
  },
  symbolDescription: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
});
