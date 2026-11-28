import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import {
  generateOutfitSuggestions,
  outfitSignature,
  type OutfitSuggestion,
} from '../../src/utils/outfitGenerator';
import { OutfitItemsRow } from '../../src/components/OutfitItemsRow';
import { TomorrowWeather } from '../../src/components/TomorrowWeather';
import { useTomorrowWeather } from '../../src/hooks/useTomorrowWeather';
import { hapticSelect, hapticSuccess } from '../../src/utils/haptics';
import { toISODate } from '../../src/utils/tripUtils';
import { theme } from '../../src/theme';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { LoadingView } from '../../src/ui/LoadingView';
import { ui } from '../../src/ui/styles';
import { useToast } from '../../src/ui/Toast';
import type { ClothingItem, Outfit } from '../../src/types';

export default function OutfitsScreen() {
  const {
    itemsById,
    visibleItems,
    outfits,
    wearLog,
    homeCity,
    addOutfit,
    toggleFavoriteOutfit,
    deleteOutfit,
    toggleWornToday,
    isLoading,
  } = useCloset();
  const showToast = useToast();
  const [seed, setSeed] = useState(0);
  const weatherState = useTomorrowWeather(homeCity);
  const { weather } = weatherState;

  const suggestions = useMemo<OutfitSuggestion[]>(
    () =>
      generateOutfitSuggestions(
        visibleItems,
        6,
        weather ? { maxTemp: weather.maxTemp, weatherCode: weather.weatherCode } : undefined
      ),
    // `seed` ist kein Eingabewert, sondern löst bewusst ein erneutes Mischen aus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visibleItems, seed, weather]
  );

  const savedSignatures = useMemo(
    () => new Set(outfits.map((o) => outfitSignature(o.itemIds))),
    [outfits]
  );

  const savedOutfits = useMemo(() => {
    const sorted = [...outfits].sort(
      (a, b) => Number(b.isFavorite) - Number(a.isFavorite) || b.createdAt - a.createdAt
    );
    return sorted
      .map((outfit) => ({
        outfit,
        outfitItems: outfit.itemIds
          .map((id) => itemsById.get(id))
          .filter((it): it is ClothingItem => it !== undefined),
      }))
      .filter((entry) => entry.outfitItems.length > 0);
  }, [outfits, itemsById]);

  const wornTodayOutfitIds = useMemo(() => {
    const today = toISODate(new Date());
    return new Set(
      wearLog.filter((e) => e.date === today && e.outfitId).map((e) => e.outfitId as string)
    );
  }, [wearLog]);

  function handleSaveSuggestion(suggestion: OutfitSuggestion) {
    hapticSuccess();
    addOutfit(suggestion.items.map((i) => i.id));
    showToast('Outfit gespeichert');
  }

  function handleToggleWorn(outfit: Outfit) {
    const nowWorn = toggleWornToday(outfit.itemIds, outfit.id);
    if (nowWorn) {
      hapticSuccess();
      showToast('Als heute getragen eingetragen');
    } else {
      hapticSelect();
      showToast('Eintrag für heute entfernt');
    }
  }

  function handleDelete(outfit: Outfit) {
    Alert.alert(
      'Outfit löschen',
      `${outfit.name ? `„${outfit.name}“` : 'Dieses Outfit'} wirklich löschen? Die Kleidungsstücke bleiben erhalten.`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Löschen', style: 'destructive', onPress: () => deleteOutfit(outfit.id) },
      ]
    );
  }

  if (isLoading) {
    return <LoadingView label="Outfits werden geladen…" />;
  }

  return (
    <ScrollView
      style={ui.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <TomorrowWeather state={weatherState} />

      <View style={styles.topButtonsRow}>
        <Button
          label="Outfit erstellen"
          icon="+"
          style={styles.topButton}
          onPress={() => router.push('/create-outfit')}
        />
        <Button
          label="Statistik"
          icon="📊"
          variant="secondary"
          style={styles.topButton}
          onPress={() => router.push('/statistics')}
        />
      </View>

      <View style={styles.headerRow}>
        <Text style={ui.sectionTitle}>Vorschläge für dich</Text>
        {suggestions.length > 0 && (
          <Button
            label="Neu mischen"
            icon="🔀"
            variant="secondary"
            size="sm"
            onPress={() => {
              hapticSelect();
              setSeed((s) => s + 1);
            }}
          />
        )}
      </View>
      {weather && suggestions.length > 0 && (
        <Text style={[ui.hint, styles.weatherHint]}>
          {weather.icon} Abgestimmt auf das Wetter von morgen ({weather.maxTemp}°)
        </Text>
      )}

      {suggestions.length === 0 ? (
        <EmptyState
          compact
          icon="✨"
          title="Noch keine Vorschläge möglich"
          description="Für Vorschläge braucht es mindestens ein Oberteil mit Hose oder Rock – oder ein Kleid."
          actionLabel="Kleidungsstück hinzufügen"
          onAction={() => router.push('/add-item')}
        />
      ) : (
        suggestions.map((suggestion) => {
          const alreadySaved = savedSignatures.has(suggestion.key);
          return (
            <View key={suggestion.key} style={[ui.card, styles.outfitCard]}>
              <OutfitItemsRow items={suggestion.items} />
              <Button
                label={alreadySaved ? 'Gespeichert' : 'Outfit speichern'}
                icon={alreadySaved ? '✓' : '💾'}
                variant="secondary"
                size="sm"
                disabled={alreadySaved}
                style={styles.cardButton}
                onPress={() => handleSaveSuggestion(suggestion)}
              />
            </View>
          );
        })
      )}

      <Text style={[ui.sectionTitle, styles.savedTitle]}>
        Gespeicherte Outfits{savedOutfits.length > 0 ? ` (${savedOutfits.length})` : ''}
      </Text>
      {savedOutfits.length === 0 ? (
        <EmptyState
          compact
          icon="👗"
          title="Noch keine Outfits gespeichert"
          description="Speichere einen Vorschlag oder stelle dein eigenes Outfit zusammen."
        />
      ) : (
        savedOutfits.map(({ outfit, outfitItems }) => {
          const hasLaundryItem = outfitItems.some((it) => it.inLaundry);
          const wornToday = wornTodayOutfitIds.has(outfit.id);
          return (
            <View key={outfit.id} style={[ui.card, styles.outfitCard]}>
              <View style={styles.outfitHeader}>
                <Text style={styles.outfitName} numberOfLines={1}>
                  {outfit.name || 'Outfit ohne Namen'}
                </Text>
                <Pressable
                  onPress={() => {
                    hapticSelect();
                    toggleFavoriteOutfit(outfit.id);
                  }}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel={outfit.isFavorite ? 'Favorit entfernen' : 'Als Favorit markieren'}
                  accessibilityState={{ selected: outfit.isFavorite }}
                >
                  <Text style={[styles.star, outfit.isFavorite && styles.starActive]}>
                    {outfit.isFavorite ? '★' : '☆'}
                  </Text>
                </Pressable>
              </View>
              {hasLaundryItem && (
                <Text style={styles.laundryHint}>🧺 Mindestens ein Teil ist in der Wäsche</Text>
              )}
              <OutfitItemsRow items={outfitItems} />
              <View style={styles.outfitActions}>
                <Button
                  label={wornToday ? 'Heute getragen' : 'Heute getragen?'}
                  icon={wornToday ? '✓' : '👕'}
                  variant={wornToday ? 'success' : 'secondary'}
                  size="sm"
                  style={styles.wornButton}
                  onPress={() => handleToggleWorn(outfit)}
                  selected={wornToday}
                  accessibilityHint={
                    wornToday ? 'Antippen, um den Eintrag zu entfernen' : undefined
                  }
                />
                <Button
                  label="Löschen"
                  variant="dangerGhost"
                  size="sm"
                  onPress={() => handleDelete(outfit)}
                  accessibilityLabel="Outfit löschen"
                />
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl * 2,
  },
  topButtonsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  topButton: {
    flex: 1,
    paddingHorizontal: theme.spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
    minHeight: 38,
  },
  weatherHint: {
    marginBottom: theme.spacing.md,
  },
  outfitCard: {
    marginBottom: theme.spacing.sm + 4,
  },
  cardButton: {
    marginTop: theme.spacing.md,
    alignSelf: 'flex-start',
  },
  savedTitle: {
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  outfitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  outfitName: {
    flex: 1,
    fontSize: theme.font.body,
    fontWeight: '700',
    color: theme.colors.text,
  },
  star: {
    fontSize: 24,
    color: theme.colors.textMuted,
  },
  starActive: {
    color: theme.colors.warning,
  },
  laundryHint: {
    fontSize: theme.font.caption,
    fontWeight: '600',
    color: theme.colors.danger,
    marginBottom: theme.spacing.sm,
  },
  outfitActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: theme.spacing.md,
  },
  wornButton: {
    alignSelf: 'flex-start',
  },
});
