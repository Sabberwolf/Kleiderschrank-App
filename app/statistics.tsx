import { useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useCloset } from '../src/context/ClosetContext';
import { CategoryChip } from '../src/components/CategoryChip';
import { getCategoryById } from '../src/data/categories';
import {
  countByItemId,
  countByOutfitId,
  filterEntriesByPeriod,
  getYear,
  type StatsPeriod,
} from '../src/utils/wearStats';
import { theme } from '../src/theme';

const PERIOD_OPTIONS: { id: StatsPeriod; label: string }[] = [
  { id: 'fruehling', label: '🌸 Frühling' },
  { id: 'sommer', label: '☀️ Sommer' },
  { id: 'herbst', label: '🍂 Herbst' },
  { id: 'winter', label: '❄️ Winter' },
  { id: 'ganzesJahr', label: '📅 Ganzes Jahr' },
];

export default function StatisticsScreen() {
  const { items, outfits, wearLog } = useCloset();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [period, setPeriod] = useState<StatsPeriod>('ganzesJahr');

  const availableYears = useMemo(() => {
    const years = new Set(wearLog.map((entry) => getYear(entry.date)));
    years.add(currentYear);
    return [...years].sort((a, b) => b - a);
  }, [wearLog, currentYear]);

  const filteredEntries = useMemo(
    () => filterEntriesByPeriod(wearLog, period, year),
    [wearLog, period, year]
  );

  const topItems = useMemo(() => countByItemId(filteredEntries).slice(0, 10), [filteredEntries]);
  const topOutfits = useMemo(
    () => countByOutfitId(filteredEntries).slice(0, 10),
    [filteredEntries]
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Jahr</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
        {availableYears.map((y) => (
          <CategoryChip
            key={y}
            label={String(y)}
            selected={year === y}
            onPress={() => setYear(y)}
          />
        ))}
      </ScrollView>

      <Text style={styles.label}>Zeitraum</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
        {PERIOD_OPTIONS.map((opt) => (
          <CategoryChip
            key={opt.id}
            label={opt.label}
            selected={period === opt.id}
            onPress={() => setPeriod(opt.id)}
          />
        ))}
      </ScrollView>

      <Text style={[styles.sectionTitle, styles.sectionSpacing]}>👗 Meistgetragene Outfits</Text>
      {topOutfits.length === 0 ? (
        <Text style={styles.emptyText}>
          Noch keine Trage-Daten für diesen Zeitraum. Tippe bei einem Outfit auf "Heute
          getragen".
        </Text>
      ) : (
        topOutfits.map(({ id, count }, index) => {
          const outfit = outfits.find((o) => o.id === id);
          if (!outfit) return null;
          const firstItem = items.find((it) => it.id === outfit.itemIds[0]);
          return (
            <View key={id} style={styles.row}>
              <Text style={styles.rank}>{index + 1}.</Text>
              {firstItem && (
                <Image
                  source={{ uri: firstItem.imageUri }}
                  style={styles.rowImage}
                  contentFit="cover"
                />
              )}
              <Text style={styles.rowLabel} numberOfLines={1}>
                {outfit.name || 'Ohne Namen'}
              </Text>
              <Text style={styles.rowCount}>{count}×</Text>
            </View>
          );
        })
      )}

      <Text style={[styles.sectionTitle, styles.sectionSpacing]}>
        ⭐ Lieblingsstücke (einzeln)
      </Text>
      {topItems.length === 0 ? (
        <Text style={styles.emptyText}>
          Noch keine Trage-Daten für diesen Zeitraum. Tippe bei einem Kleidungsstück auf "Heute
          getragen".
        </Text>
      ) : (
        topItems.map(({ id, count }, index) => {
          const item = items.find((it) => it.id === id);
          if (!item) return null;
          const category = getCategoryById(item.category);
          return (
            <View key={id} style={styles.row}>
              <Text style={styles.rank}>{index + 1}.</Text>
              <Image source={{ uri: item.imageUri }} style={styles.rowImage} contentFit="cover" />
              <Text style={styles.rowLabel} numberOfLines={1}>
                {item.name || category.label}
              </Text>
              <Text style={styles.rowCount}>{count}×</Text>
            </View>
          );
        })
      )}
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
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  chipScroll: {
    maxHeight: 44,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
  },
  sectionSpacing: {
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  rank: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textMuted,
    width: 20,
  },
  rowImage: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.border,
  },
  rowLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: theme.colors.text,
  },
  rowCount: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.primary,
  },
});
