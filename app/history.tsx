import { useMemo } from 'react';
import { Alert, SectionList, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCloset } from '../src/context/ClosetContext';
import { getItemDisplayName } from '../src/components/ClothingCard';
import { makeStyles, useTheme } from '../src/theme';
import { EmptyState } from '../src/ui/EmptyState';
import { IconButton } from '../src/ui/IconButton';
import { useUi } from '../src/ui/styles';
import { formatDayLabel } from '../src/utils/wearDates';
import type { ClothingItem, WearLogEntry } from '../src/types';

const MAX_THUMBNAILS = 4;

interface Row {
  entry: WearLogEntry;
  title: string;
  items: ClothingItem[];
}

/** Trage-Verlauf: Was wurde wann getragen? Einzelne Einträge lassen sich wieder löschen. */
export default function HistoryScreen() {
  const { wearLog, itemsById, outfitsById, deleteWearLogEntry } = useCloset();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();

  const sections = useMemo(() => {
    const byDay = new Map<string, Row[]>();
    const sorted = [...wearLog].sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
    );
    for (const entry of sorted) {
      const items = entry.itemIds
        .map((id) => itemsById.get(id))
        .filter((it): it is ClothingItem => it !== undefined);
      if (items.length === 0) continue;
      const outfit = entry.outfitId ? outfitsById.get(entry.outfitId) : undefined;
      const title = outfit
        ? outfit.name || 'Outfit ohne Namen'
        : items.map(getItemDisplayName).join(', ');
      const rows = byDay.get(entry.date) ?? [];
      rows.push({ entry, title, items });
      byDay.set(entry.date, rows);
    }
    return [...byDay.entries()].map(([date, data]) => ({ date, data }));
  }, [wearLog, itemsById, outfitsById]);

  function confirmDelete(row: Row, dayLabel: string) {
    Alert.alert('Eintrag löschen', `„${row.title}“ für ${dayLabel} aus dem Verlauf entfernen?`, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Löschen', style: 'destructive', onPress: () => deleteWearLogEntry(row.entry.id) },
    ]);
  }

  if (sections.length === 0) {
    return (
      <View style={ui.screen}>
        <EmptyState
          icon="time"
          title="Noch kein Verlauf"
          description="Sobald du ein Outfit oder Kleidungsstück als getragen einträgst, erscheint es hier."
        />
      </View>
    );
  }

  return (
    <SectionList
      style={ui.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + theme.spacing.xl }]}
      sections={sections}
      keyExtractor={(row) => row.entry.id}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => (
        <Text style={[ui.sectionTitle, styles.dayTitle]} accessibilityRole="header">
          {formatDayLabel(section.date)}
        </Text>
      )}
      renderItem={({ item: row, section }) => (
        <View style={styles.row}>
          <View style={styles.thumbnails}>
            {row.items.slice(0, MAX_THUMBNAILS).map((item) => (
              <Image
                key={item.id}
                source={{ uri: item.imageUri }}
                style={styles.thumbnail}
                contentFit="cover"
                accessibilityIgnoresInvertColors
              />
            ))}
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle} numberOfLines={2}>
              {row.title}
            </Text>
            <Text style={ui.hint}>
              {row.entry.outfitId ? 'Outfit · ' : ''}
              {row.items.length} Teil{row.items.length === 1 ? '' : 'e'}
            </Text>
          </View>
          <IconButton
            icon="trash"
            color={theme.colors.textMuted}
            accessibilityLabel={`Eintrag ${row.title} löschen`}
            onPress={() => confirmDelete(row, formatDayLabel(section.date))}
          />
        </View>
      )}
    />
  );
}

const useStyles = makeStyles((theme) => ({
  content: {
    padding: theme.spacing.md,
  },
  dayTitle: {
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm + 4,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.sm,
    paddingLeft: theme.spacing.sm + 4,
    paddingRight: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  thumbnails: {
    flexDirection: 'row',
    gap: 4,
  },
  thumbnail: {
    width: 32,
    height: 42,
    borderRadius: 6,
    backgroundColor: theme.colors.surfaceMuted,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
}));
