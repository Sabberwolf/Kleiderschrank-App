import { useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useCloset } from '../src/context/ClosetContext';
import { CategoryChip } from '../src/components/CategoryChip';
import { getItemDisplayName } from '../src/components/ClothingCard';
import {
  countByItemId,
  countByOutfitId,
  filterEntriesByPeriod,
  getYear,
  type StatsPeriod,
} from '../src/utils/wearStats';
import { makeStyles, useTheme } from '../src/theme';
import { Button } from '../src/ui/Button';
import { EmptyState } from '../src/ui/EmptyState';
import { Icon, type IconName } from '../src/ui/Icon';
import { useUi } from '../src/ui/styles';
import type { ClothingItem } from '../src/types';

const PERIOD_OPTIONS: { id: StatsPeriod; label: string; icon: IconName }[] = [
  { id: 'ganzesJahr', label: 'Ganzes Jahr', icon: 'calendar' },
  { id: 'fruehling', label: 'Frühling', icon: 'flower' },
  { id: 'sommer', label: 'Sommer', icon: 'sunnyOutline' },
  { id: 'herbst', label: 'Herbst', icon: 'leaf' },
  { id: 'winter', label: 'Winter', icon: 'snow' },
];

const TOP_COUNT = 10;
const UNWORN_PREVIEW_COUNT = 8;

interface RankedRow {
  id: string;
  label: string;
  imageUri?: string;
  count: number;
}

export default function StatisticsScreen() {
  const { items, itemsById, outfits, wearLog } = useCloset();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();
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

  const itemCounts = useMemo(() => countByItemId(filteredEntries), [filteredEntries]);

  // Erst auf vorhandene Einträge filtern, dann kürzen - sonst entstünden Lücken in der
  // Rangfolge ("1., 3., 4.").
  const topItems = useMemo<RankedRow[]>(
    () =>
      itemCounts
        .map(({ id, count }) => ({ item: itemsById.get(id), count }))
        .filter((row): row is { item: ClothingItem; count: number } => row.item !== undefined)
        .slice(0, TOP_COUNT)
        .map(({ item, count }) => ({
          id: item.id,
          label: getItemDisplayName(item),
          imageUri: item.imageUri,
          count,
        })),
    [itemCounts, itemsById]
  );

  const topOutfits = useMemo<RankedRow[]>(() => {
    const outfitsById = new Map(outfits.map((o) => [o.id, o]));
    return countByOutfitId(filteredEntries)
      .map(({ id, count }) => ({ outfit: outfitsById.get(id), count }))
      .filter((row) => row.outfit !== undefined)
      .slice(0, TOP_COUNT)
      .map(({ outfit, count }) => ({
        id: outfit!.id,
        label: outfit!.name || 'Outfit ohne Namen',
        imageUri: itemsById.get(outfit!.itemIds[0])?.imageUri,
        count,
      }));
  }, [filteredEntries, outfits, itemsById]);

  const wornItemIds = useMemo(() => new Set(itemCounts.map((c) => c.id)), [itemCounts]);
  const unwornItems = useMemo(
    () => items.filter((item) => !wornItemIds.has(item.id)),
    [items, wornItemIds]
  );
  const wornItemCount = items.length - unwornItems.length;

  return (
    <ScrollView
      style={ui.screen}
      contentContainerStyle={[ui.formContent, { paddingBottom: insets.bottom + theme.spacing.xl }]}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {availableYears.map((y) => (
          <CategoryChip
            key={y}
            label={String(y)}
            selected={year === y}
            onPress={() => setYear(y)}
          />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {PERIOD_OPTIONS.map((opt) => (
          <CategoryChip
            key={opt.id}
            label={opt.label}
            icon={opt.icon}
            selected={period === opt.id}
            onPress={() => setPeriod(opt.id)}
          />
        ))}
      </ScrollView>

      <View style={styles.tiles}>
        <Tile value={String(filteredEntries.length)} label="Trage-Einträge" />
        <Tile value={`${wornItemCount}/${items.length}`} label="Teile getragen" />
        <Tile value={String(unwornItems.length)} label="ungetragen" />
      </View>

      {filteredEntries.length === 0 ? (
        <EmptyState
          compact
          icon="stats"
          title="Noch keine Trage-Daten"
          description="Tippe bei einem Outfit oder Kleidungsstück auf „Heute getragen?“, um die Statistik zu füllen."
          style={styles.empty}
        />
      ) : (
        <>
          <Ranking title="Lieblingsstücke" icon="star" rows={topItems} />
          <Ranking
            title="Meistgetragene Outfits"
            icon="sparkles"
            rows={topOutfits}
            emptyText="In diesem Zeitraum wurde kein gespeichertes Outfit als getragen markiert."
          />
        </>
      )}

      {wearLog.length > 0 && (
        <Button
          label="Trage-Verlauf ansehen"
          icon="time"
          variant="secondary"
          size="sm"
          onPress={() => router.push('/history')}
          style={styles.historyButton}
        />
      )}

      {unwornItems.length > 0 && filteredEntries.length > 0 && (
        <>
          <View style={[ui.iconRow, styles.sectionTitle]}>
            <Icon name="moon" size={18} color={theme.colors.primaryText} />
            <Text style={ui.sectionTitle} accessibilityRole="header">
              Schrankhüter
            </Text>
          </View>
          <Text style={[ui.hint, styles.sectionHint]}>
            In diesem Zeitraum nicht getragen – vielleicht eine Idee fürs nächste Outfit?
          </Text>
          <View style={styles.unwornRow}>
            {unwornItems.slice(0, UNWORN_PREVIEW_COUNT).map((item) => (
              <Image
                key={item.id}
                source={{ uri: item.imageUri }}
                style={styles.unwornImage}
                contentFit="cover"
                accessibilityLabel={getItemDisplayName(item)}
              />
            ))}
            {unwornItems.length > UNWORN_PREVIEW_COUNT && (
              <View style={[styles.unwornImage, styles.unwornMore]}>
                <Text style={styles.unwornMoreText}>
                  +{unwornItems.length - UNWORN_PREVIEW_COUNT}
                </Text>
              </View>
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.tileLabel} numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </Text>
    </View>
  );
}

function Ranking({
  title,
  icon,
  rows,
  emptyText,
}: {
  title: string;
  icon: IconName;
  rows: RankedRow[];
  emptyText?: string;
}) {
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();
  const maxCount = rows[0]?.count ?? 1;
  return (
    <>
      <View style={[ui.iconRow, styles.sectionTitle]}>
        <Icon name={icon} size={18} color={theme.colors.primaryText} />
        <Text style={ui.sectionTitle} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {rows.length === 0 ? (
        <Text style={ui.muted}>{emptyText ?? 'Keine Daten für diesen Zeitraum.'}</Text>
      ) : (
        <View style={styles.rankCard}>
          {rows.map((row, index) => (
            <View
              key={row.id}
              style={[styles.row, index > 0 && styles.rowDivider]}
              accessible
              accessibilityLabel={`Platz ${index + 1}: ${row.label}, ${row.count} mal getragen`}
            >
              <Text style={styles.rank}>{index + 1}</Text>
              {row.imageUri ? (
                <Image source={{ uri: row.imageUri }} style={styles.rowImage} contentFit="cover" />
              ) : (
                <View style={styles.rowImage} />
              )}
              <View style={styles.rowBody}>
                <View style={styles.rowTextLine}>
                  <Text style={styles.rowLabel} numberOfLines={1}>
                    {row.label}
                  </Text>
                  <Text style={styles.rowCount}>{row.count}×</Text>
                </View>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${(row.count / maxCount) * 100}%` }]} />
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
    </>
  );
}

const useStyles = makeStyles((theme) => ({
  tiles: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  tile: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.xs,
  },
  tileValue: {
    fontSize: theme.font.heading,
    fontWeight: '800',
    color: theme.colors.primaryText,
  },
  tileLabel: {
    marginTop: 2,
    fontSize: theme.font.caption,
    color: theme.colors.textMuted,
  },
  empty: {
    marginTop: theme.spacing.lg,
  },
  historyButton: {
    alignSelf: 'flex-start',
    marginTop: theme.spacing.lg,
  },
  sectionTitle: {
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  sectionHint: {
    marginBottom: theme.spacing.sm + 4,
  },
  rankCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.sm + 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.sm + 2,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  rank: {
    width: 22,
    fontSize: theme.font.small,
    fontWeight: '800',
    color: theme.colors.primaryText,
    textAlign: 'center',
  },
  rowImage: {
    width: 42,
    height: 52,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceMuted,
  },
  rowBody: {
    flex: 1,
    gap: 6,
  },
  rowTextLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  rowLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
  rowCount: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.primaryText,
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.surfaceMuted,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
  },
  unwornRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  unwornImage: {
    width: 62,
    height: 78,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceMuted,
  },
  unwornMore: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  unwornMoreText: {
    fontSize: theme.font.body,
    fontWeight: '800',
    color: theme.colors.textMuted,
  },
}));
