import { useMemo, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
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
import { useWearDayPicker } from '../../src/hooks/useWearDayPicker';
import { hapticSelect, hapticSuccess } from '../../src/utils/haptics';
import { toISODate } from '../../src/utils/tripUtils';
import { makeStyles, useTheme } from '../../src/theme';
import { showActionSheet } from '../../src/ui/ActionSheet';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { Fab } from '../../src/ui/Fab';
import { Icon } from '../../src/ui/Icon';
import { IconButton } from '../../src/ui/IconButton';
import { LoadingView } from '../../src/ui/LoadingView';
import { SegmentedControl } from '../../src/ui/SegmentedControl';
import { useUi } from '../../src/ui/styles';
import { useToast } from '../../src/ui/Toast';
import type { ClothingItem, Outfit } from '../../src/types';

type Segment = 'saved' | 'suggestions';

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
  const pickWearDay = useWearDayPicker();
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();
  const [chosenSegment, setChosenSegment] = useState<Segment | null>(null);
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

  // Wer schon Outfits gespeichert hat, sieht zuerst die eigenen - sonst die Vorschläge.
  const segment: Segment = chosenSegment ?? (savedOutfits.length > 0 ? 'saved' : 'suggestions');

  function handleSaveSuggestion(suggestion: OutfitSuggestion) {
    hapticSuccess();
    addOutfit(suggestion.items.map((i) => i.id));
    showToast('Outfit gespeichert', {
      actionLabel: 'Ansehen',
      onAction: () => setChosenSegment('saved'),
    });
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

  function handleMore(outfit: Outfit) {
    hapticSelect();
    showActionSheet({
      title: outfit.name || 'Outfit ohne Namen',
      options: [
        {
          label: 'Bearbeiten',
          icon: 'pencil',
          onPress: () => router.push({ pathname: '/create-outfit', params: { id: outfit.id } }),
        },
        {
          label: 'An einem anderen Tag getragen',
          icon: 'calendar',
          onPress: () => pickWearDay(outfit.itemIds, outfit.id),
        },
        { label: 'Löschen', icon: 'trash', destructive: true, onPress: () => handleDelete(outfit) },
      ],
    });
  }

  if (isLoading) {
    return <LoadingView label="Outfits werden geladen…" />;
  }

  return (
    <View style={ui.screen}>
      <View style={styles.segmentWrap}>
        <SegmentedControl<Segment>
          accessibilityLabel="Ansicht"
          value={segment}
          onChange={setChosenSegment}
          options={[
            {
              value: 'saved',
              label: `Meine Outfits${savedOutfits.length > 0 ? ` (${savedOutfits.length})` : ''}`,
            },
            { value: 'suggestions', label: 'Vorschläge' },
          ]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {segment === 'saved' ? (
          savedOutfits.length === 0 ? (
            <EmptyState
              compact
              icon="sparklesOutline"
              title="Noch keine Outfits gespeichert"
              description="Stelle dein eigenes Outfit zusammen oder speichere einen der Vorschläge."
              actionLabel="Vorschläge ansehen"
              onAction={() => setChosenSegment('suggestions')}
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
                    <IconButton
                      icon={outfit.isFavorite ? 'star' : 'starOutline'}
                      color={outfit.isFavorite ? theme.colors.warning : theme.colors.textMuted}
                      accessibilityLabel={
                        outfit.isFavorite ? 'Favorit entfernen' : 'Als Favorit markieren'
                      }
                      onPress={() => {
                        hapticSelect();
                        toggleFavoriteOutfit(outfit.id);
                      }}
                      style={styles.starButton}
                    />
                  </View>
                  {hasLaundryItem && (
                    <View style={[ui.iconRow, styles.laundryHint]}>
                      <Icon name="basketOutline" size={14} color={theme.colors.dangerText} />
                      <Text style={styles.laundryHintText}>
                        Mindestens ein Teil ist in der Wäsche
                      </Text>
                    </View>
                  )}
                  <OutfitItemsRow items={outfitItems} />
                  <View style={styles.outfitActions}>
                    <Button
                      label={wornToday ? 'Heute getragen' : 'Heute getragen?'}
                      icon={wornToday ? 'checkDone' : 'shirtOutline'}
                      variant={wornToday ? 'success' : 'secondary'}
                      size="sm"
                      onPress={() => handleToggleWorn(outfit)}
                      selected={wornToday}
                      accessibilityHint={
                        wornToday ? 'Antippen, um den Eintrag zu entfernen' : undefined
                      }
                    />
                    <IconButton
                      icon="more"
                      filled
                      accessibilityLabel={`Aktionen für ${outfit.name || 'Outfit ohne Namen'}`}
                      onPress={() => handleMore(outfit)}
                    />
                  </View>
                </View>
              );
            })
          )
        ) : (
          <>
            <TomorrowWeather state={weatherState} />
            {suggestions.length === 0 ? (
              <EmptyState
                compact
                icon="sparklesOutline"
                title="Noch keine Vorschläge möglich"
                description="Für Vorschläge braucht es mindestens ein Oberteil mit Hose oder Rock – oder ein Kleid."
                actionLabel="Kleidungsstück hinzufügen"
                onAction={() => router.push('/add-item')}
              />
            ) : (
              <>
                <View style={styles.suggestionHeader}>
                  <Text style={[ui.hint, styles.suggestionHint]}>
                    {weather
                      ? `Abgestimmt auf das Wetter von morgen (${weather.maxTemp}°)`
                      : 'Farblich und im Stil passend kombiniert'}
                  </Text>
                  <Button
                    label="Neu mischen"
                    icon="shuffle"
                    variant="secondary"
                    size="sm"
                    onPress={() => {
                      hapticSelect();
                      setSeed((s) => s + 1);
                    }}
                  />
                </View>
                {suggestions.map((suggestion) => {
                  const alreadySaved = savedSignatures.has(suggestion.key);
                  return (
                    <View key={suggestion.key} style={[ui.card, styles.outfitCard]}>
                      <OutfitItemsRow items={suggestion.items} />
                      <Button
                        label={alreadySaved ? 'Gespeichert' : 'Outfit speichern'}
                        icon={alreadySaved ? 'bookmark' : 'bookmarkOutline'}
                        variant="secondary"
                        size="sm"
                        disabled={alreadySaved}
                        style={styles.saveButton}
                        onPress={() => handleSaveSuggestion(suggestion)}
                      />
                    </View>
                  );
                })}
              </>
            )}
          </>
        )}
      </ScrollView>

      <Fab
        label="Outfit"
        accessibilityLabel="Outfit erstellen"
        onPress={() => router.push('/create-outfit')}
      />
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  segmentWrap: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  content: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl * 3,
  },
  outfitCard: {
    marginBottom: theme.spacing.sm + 4,
  },
  outfitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  outfitName: {
    flex: 1,
    fontSize: theme.font.body,
    fontWeight: '700',
    color: theme.colors.text,
  },
  starButton: {
    marginRight: -theme.spacing.sm,
    marginTop: -theme.spacing.sm,
  },
  laundryHint: {
    marginBottom: theme.spacing.sm,
  },
  laundryHintText: {
    fontSize: theme.font.caption,
    fontWeight: '600',
    color: theme.colors.dangerText,
  },
  outfitActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: theme.spacing.md,
  },
  suggestionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm + 4,
  },
  suggestionHint: {
    flex: 1,
  },
  saveButton: {
    marginTop: theme.spacing.md,
    alignSelf: 'flex-start',
  },
}));
