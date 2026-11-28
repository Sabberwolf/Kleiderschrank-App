import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { generateOutfitSuggestions, type OutfitSuggestion } from '../../src/utils/outfitGenerator';
import { OutfitItemsRow } from '../../src/components/OutfitItemsRow';
import { TomorrowWeather } from '../../src/components/TomorrowWeather';
import { useTomorrowWeather } from '../../src/hooks/useTomorrowWeather';
import { hapticSuccess } from '../../src/utils/haptics';
import { theme } from '../../src/theme';
import type { ClothingItem } from '../../src/types';

export default function OutfitsScreen() {
  const {
    items,
    visibleItems,
    outfits,
    homeCity,
    addOutfit,
    toggleFavoriteOutfit,
    deleteOutfit,
    logWear,
    isLoading,
  } = useCloset();
  const [seed, setSeed] = useState(0);
  const { weather } = useTomorrowWeather(homeCity);

  const suggestions = useMemo<OutfitSuggestion[]>(
    () =>
      generateOutfitSuggestions(
        visibleItems,
        6,
        weather ? { maxTemp: weather.maxTemp, weatherCode: weather.weatherCode } : undefined
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visibleItems, seed, weather]
  );

  const savedOutfits = useMemo(
    () =>
      [...outfits].sort(
        (a, b) => Number(b.isFavorite) - Number(a.isFavorite) || b.createdAt - a.createdAt
      ),
    [outfits]
  );

  function itemsForOutfit(itemIds: string[]): ClothingItem[] {
    return itemIds
      .map((id) => items.find((it) => it.id === id))
      .filter((it): it is ClothingItem => Boolean(it));
  }

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <Text style={styles.mutedText}>Lade Outfits…</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TomorrowWeather />

      <View style={styles.topButtonsRow}>
        <Pressable
          style={[styles.createButton, styles.topButtonFlex]}
          onPress={() => router.push('/create-outfit')}
        >
          <Text style={styles.createButtonText}>+ Outfit erstellen</Text>
        </Pressable>
        <Pressable
          style={[styles.statsButton, styles.topButtonFlex]}
          onPress={() => router.push('/statistics')}
        >
          <Text style={styles.statsButtonText}>📊 Statistik</Text>
        </Pressable>
      </View>

      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Vorschläge für heute</Text>
        <Pressable style={styles.refreshButton} onPress={() => setSeed((s) => s + 1)}>
          <Text style={styles.refreshButtonText}>🔀 Neu mischen</Text>
        </Pressable>
      </View>
      {weather && (
        <Text style={styles.weatherHint}>
          {weather.icon} Berücksichtigt das Wetter von morgen ({weather.maxTemp}°)
        </Text>
      )}

      {suggestions.length === 0 ? (
        <Text style={styles.emptyText}>
          Noch nicht genug Kleidungsstücke für Vorschläge. Füge z. B. ein Oberteil, eine
          Hose und Schuhe hinzu.
        </Text>
      ) : (
        suggestions.map((suggestion) => (
          <View key={suggestion.key} style={styles.outfitCard}>
            <OutfitItemsRow items={suggestion.items} />
            <Pressable
              style={styles.saveOutfitButton}
              onPress={() => addOutfit(suggestion.items.map((i) => i.id))}
            >
              <Text style={styles.saveOutfitButtonText}>💾 Outfit speichern</Text>
            </Pressable>
          </View>
        ))
      )}

      <Text style={[styles.sectionTitle, styles.favoritesTitle]}>Gespeicherte Outfits</Text>
      {savedOutfits.length === 0 ? (
        <Text style={styles.emptyText}>Noch keine Outfits gespeichert.</Text>
      ) : (
        <FlatList
          data={savedOutfits}
          scrollEnabled={false}
          keyExtractor={(o) => o.id}
          renderItem={({ item: outfit }) => {
            const outfitItems = itemsForOutfit(outfit.itemIds);
            if (outfitItems.length === 0) return null;
            const hasLaundryItem = outfitItems.some((it) => it.inLaundry);
            return (
              <View style={styles.outfitCard}>
                {outfit.name ? <Text style={styles.outfitName}>{outfit.name}</Text> : null}
                {hasLaundryItem && (
                  <Text style={styles.laundryHint}>🧺 Ein Teil ist in der Wäsche</Text>
                )}
                <OutfitItemsRow items={outfitItems} />
                <Pressable
                  style={styles.wornButton}
                  onPress={() => {
                    hapticSuccess();
                    logWear(outfit.itemIds, outfit.id);
                  }}
                >
                  <Text style={styles.wornButtonText}>👕 Heute getragen</Text>
                </Pressable>
                <View style={styles.favoriteActions}>
                  <Pressable onPress={() => toggleFavoriteOutfit(outfit.id)}>
                    <Text style={styles.favoriteActionText}>
                      {outfit.isFavorite ? '★ Favorit' : '☆ Favorisieren'}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => deleteOutfit(outfit.id)}>
                    <Text style={[styles.favoriteActionText, { color: theme.colors.danger }]}>
                      Löschen
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mutedText: {
    color: theme.colors.textMuted,
  },
  content: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  topButtonsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  topButtonFlex: {
    flex: 1,
  },
  createButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
  },
  createButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  statsButton: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
  },
  statsButtonText: {
    color: theme.colors.text,
    fontWeight: '700',
    fontSize: 15,
  },
  wornButton: {
    marginTop: theme.spacing.sm,
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },
  wornButtonText: {
    color: theme.colors.text,
    fontWeight: '600',
    fontSize: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
  },
  favoritesTitle: {
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  refreshButton: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },
  refreshButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text,
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  weatherHint: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.sm,
  },
  outfitCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  outfitName: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  laundryHint: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.danger,
    marginBottom: theme.spacing.sm,
  },
  saveOutfitButton: {
    marginTop: theme.spacing.sm,
    alignSelf: 'flex-start',
  },
  saveOutfitButtonText: {
    color: theme.colors.primary,
    fontWeight: '600',
    fontSize: 13,
  },
  favoriteActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.sm,
  },
  favoriteActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text,
  },
});
