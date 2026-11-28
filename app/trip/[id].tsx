import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { getItemDisplayName } from '../../src/components/ClothingCard';
import { DateField } from '../../src/components/DateField';
import { OutfitItemsRow } from '../../src/components/OutfitItemsRow';
import { SelectableOutfitCard } from '../../src/components/SelectableOutfitCard';
import { useCommitOnUnmount } from '../../src/hooks/useCommitOnUnmount';
import {
  describeTripTiming,
  findOverlappingTrips,
  getTripDayCount,
  parseISODate,
  toISODate,
} from '../../src/utils/tripUtils';
import {
  generateOutfitSuggestions,
  isRainyOrSnowyWeatherCode,
  type OutfitSuggestion,
  type WeatherContext,
} from '../../src/utils/outfitGenerator';
import { buildPackingList, getPackingProgress, type PackingEntry } from '../../src/utils/packing';
import { hapticSelect, hapticSuccess } from '../../src/utils/haptics';
import { LIMITS } from '../../src/utils/validation';
import {
  fetchDailyForecast,
  geocodeCity,
  getForecastWindow,
  getWeatherInfo,
  type DailyWeather,
} from '../../src/services/weather';
import { makeStyles, useTheme } from '../../src/theme';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { FormScroll } from '../../src/ui/FormScroll';
import { Icon } from '../../src/ui/Icon';
import { IconButton } from '../../src/ui/IconButton';
import { useUi } from '../../src/ui/styles';
import { TextField } from '../../src/ui/TextField';
import { useToast } from '../../src/ui/Toast';
import type { ClothingItem, Trip } from '../../src/types';

type WeatherErrorKind = 'range' | 'notfound' | 'error' | null;

const MAX_SUGGESTED_LOOKS = 6;

export default function TripDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { trips, isLoading } = useCloset();
  const ui = useUi();
  const trip = trips.find((t) => t.id === id);

  if (isLoading) return null;

  if (!trip) {
    return (
      <View style={ui.screen}>
        <EmptyState
          icon="help"
          title="Nicht mehr vorhanden"
          description="Diese Reise existiert nicht mehr."
          actionLabel="Zurück"
          onAction={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      </View>
    );
  }

  return <TripDetailContent key={trip.id} trip={trip} />;
}

function TripDetailContent({ trip }: { trip: Trip }) {
  const {
    itemsById,
    outfitsById,
    visibleItems,
    outfits,
    trips,
    updateTrip,
    deleteTrip,
    addOutfits,
    removeItemFromTrip,
    setItemsPacked,
  } = useCloset();
  const showToast = useToast();
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();
  const [name, setName] = useState(trip.name);
  const [destination, setDestination] = useState(trip.destination);

  const [forecast, setForecast] = useState<DailyWeather[] | null>(null);
  const [forecastPlace, setForecastPlace] = useState('');
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<WeatherErrorKind>(null);
  const [weatherAttempt, setWeatherAttempt] = useState(0);

  const [suggestions, setSuggestions] = useState<OutfitSuggestion[] | null>(null);
  const [showAllOutfits, setShowAllOutfits] = useState(false);

  const startDate = parseISODate(trip.startDate);
  const endDate = parseISODate(trip.endDate);
  const dayCount = getTripDayCount(trip);

  const overlapping = useMemo(
    () => findOverlappingTrips(trips, trip.startDate, trip.endDate, trip.id),
    [trips, trip.startDate, trip.endDate, trip.id]
  );

  const packingList = useMemo(
    () => buildPackingList(trip, outfitsById, itemsById),
    [trip, outfitsById, itemsById]
  );
  const progress = getPackingProgress(packingList);
  const allPacked = progress.total > 0 && progress.packed === progress.total;

  const outfitRows = useMemo(
    () =>
      outfits
        .map((outfit) => ({
          outfit,
          outfitItems: outfit.itemIds
            .map((itemId) => itemsById.get(itemId))
            .filter((it): it is ClothingItem => it !== undefined),
          selected: trip.outfitIds.includes(outfit.id),
        }))
        .filter((entry) => entry.outfitItems.length > 0),
    [outfits, itemsById, trip.outfitIds]
  );
  const selectedOutfitRows = outfitRows.filter((row) => row.selected);
  const otherOutfitCount = outfitRows.length - selectedOutfitRows.length;
  const visibleOutfitRows = showAllOutfits ? outfitRows : selectedOutfitRows;

  function commitTextFields() {
    const changes: Partial<Trip> = {};
    if (name.trim() && name.trim() !== trip.name) changes.name = name;
    if (destination.trim() !== trip.destination) changes.destination = destination;
    if (Object.keys(changes).length > 0) updateTrip(trip.id, changes);
  }
  useCommitOnUnmount(commitTextFields);

  useEffect(() => {
    let cancelled = false;

    async function loadWeather() {
      setForecast(null);
      setWeatherError(null);
      if (!trip.destination.trim()) {
        setWeatherLoading(false);
        return;
      }
      // Nur den Teil der Reise abfragen, für den es überhaupt eine Vorhersage gibt.
      const window = getForecastWindow(trip.startDate, trip.endDate);
      if (!window) {
        setWeatherLoading(false);
        setWeatherError('range');
        return;
      }
      setWeatherLoading(true);
      try {
        const geo = await geocodeCity(trip.destination);
        if (cancelled) return;
        if (!geo) {
          setWeatherError('notfound');
          return;
        }
        const days = await fetchDailyForecast(geo.lat, geo.lon, window.start, window.end);
        if (cancelled) return;
        setForecastPlace(geo.displayName);
        setForecast(days);
      } catch {
        if (!cancelled) setWeatherError('error');
      } finally {
        if (!cancelled) setWeatherLoading(false);
      }
    }

    loadWeather();
    return () => {
      cancelled = true;
    };
  }, [trip.destination, trip.startDate, trip.endDate, weatherAttempt]);

  function handleDelete() {
    Alert.alert(
      'Reise löschen',
      `Möchtest du „${trip.name}“ mitsamt Packliste wirklich löschen? Deine Kleidungsstücke und Outfits bleiben erhalten.`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Löschen',
          style: 'destructive',
          onPress: () => {
            router.back();
            deleteTrip(trip.id);
          },
        },
      ]
    );
  }

  function toggleOutfit(outfitId: string) {
    hapticSelect();
    const next = trip.outfitIds.includes(outfitId)
      ? trip.outfitIds.filter((o) => o !== outfitId)
      : [...trip.outfitIds, outfitId];
    updateTrip(trip.id, { outfitIds: next });
  }

  function togglePacked(entry: PackingEntry) {
    hapticSelect();
    setItemsPacked(trip.id, [entry.item.id], !entry.packed);
  }

  function handleToggleAll() {
    const ids = packingList.map((entry) => entry.item.id);
    setItemsPacked(trip.id, ids, !allPacked);
    if (!allPacked) {
      hapticSuccess();
      showToast('Alles eingepackt – gute Reise!');
    }
  }

  function suggestLooks() {
    const outfitCount = Math.min(dayCount, MAX_SUGGESTED_LOOKS);

    let weatherContext: WeatherContext | undefined;
    if (forecast && forecast.length > 0) {
      const avgMaxTemp = forecast.reduce((sum, d) => sum + d.maxTemp, 0) / forecast.length;
      const worstDay =
        forecast.find((d) => isRainyOrSnowyWeatherCode(d.weatherCode)) ??
        forecast.reduce((coldest, d) => (d.maxTemp < coldest.maxTemp ? d : coldest), forecast[0]);
      weatherContext = { maxTemp: avgMaxTemp, weatherCode: worstDay.weatherCode };
    }

    setSuggestions(generateOutfitSuggestions(visibleItems, outfitCount, weatherContext));
  }

  function acceptSuggestions() {
    if (!suggestions || suggestions.length === 0) return;
    const newOutfitIds = addOutfits(
      suggestions.map((suggestion, index) => ({
        itemIds: suggestion.items.map((it) => it.id),
        name: `${trip.name} – Look ${index + 1}`.slice(0, LIMITS.name),
      }))
    );
    updateTrip(trip.id, { outfitIds: [...trip.outfitIds, ...newOutfitIds] });
    setSuggestions(null);
    hapticSuccess();
    showToast(
      `${newOutfitIds.length} Look${newOutfitIds.length === 1 ? '' : 's'} übernommen – die Teile stehen jetzt auf der Packliste`
    );
  }

  return (
    <FormScroll>
      <View style={styles.summary}>
        <Text style={styles.summaryTitle} numberOfLines={2}>
          {trip.name}
        </Text>
        <Text style={styles.summaryMeta}>
          {dayCount} Tag{dayCount === 1 ? '' : 'e'} · {describeTripTiming(trip)}
        </Text>
      </View>

      {overlapping.length > 0 && (
        <View style={ui.warningBox}>
          <Icon name="warning" size={16} color={theme.colors.dangerText} />
          <Text style={ui.warningText}>
            Überschneidet sich mit „{overlapping.map((t) => t.name).join('“, „')}“
          </Text>
        </View>
      )}

      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        onBlur={commitTextFields}
        maxLength={LIMITS.name}
        error={name.trim() ? null : 'Der Name darf nicht leer sein.'}
        returnKeyType="done"
      />

      <TextField
        label="Reiseziel (für die Wettervorhersage)"
        value={destination}
        onChangeText={setDestination}
        onBlur={commitTextFields}
        placeholder="z. B. Rom"
        maxLength={LIMITS.city}
        autoCorrect={false}
        returnKeyType="done"
      />

      <View style={styles.dateRow}>
        <View style={styles.flex}>
          <DateField
            label="Von"
            value={startDate}
            onChange={(d) => updateTrip(trip.id, { startDate: toISODate(d) })}
          />
        </View>
        <View style={styles.flex}>
          <DateField
            label="Bis"
            value={endDate}
            minimumDate={startDate}
            onChange={(d) => updateTrip(trip.id, { endDate: toISODate(d) })}
          />
        </View>
      </View>

      <Text style={ui.label}>Wettervorhersage</Text>
      {weatherLoading ? (
        <View style={styles.inlineRow}>
          <ActivityIndicator color={theme.colors.travelText} />
          <Text style={ui.muted}>Wettervorhersage wird geladen…</Text>
        </View>
      ) : !trip.destination.trim() ? (
        <Text style={ui.muted}>Gib ein Reiseziel ein, um die Wettervorhersage zu sehen.</Text>
      ) : weatherError === 'range' ? (
        <Text style={ui.muted}>
          Eine Vorhersage gibt es nur für die nächsten 16 Tage – diese Reise liegt außerhalb.
        </Text>
      ) : weatherError === 'notfound' ? (
        <Text style={ui.muted}>Der Ort „{trip.destination}“ wurde nicht gefunden.</Text>
      ) : weatherError === 'error' ? (
        <View style={styles.inlineRow}>
          <Text style={[ui.muted, styles.flex]}>
            Die Wettervorhersage konnte nicht geladen werden.
          </Text>
          <Button
            label="Erneut"
            icon="refresh"
            variant="secondary"
            size="sm"
            onPress={() => setWeatherAttempt((n) => n + 1)}
            accessibilityLabel="Wettervorhersage erneut laden"
          />
        </View>
      ) : forecast && forecast.length > 0 ? (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.weatherScroll}
          >
            {forecast.map((day) => {
              const info = getWeatherInfo(day.weatherCode);
              const dateObj = parseISODate(day.date);
              const weekday = dateObj.toLocaleDateString('de-DE', { weekday: 'short' });
              const dayMonth = dateObj.toLocaleDateString('de-DE', {
                day: '2-digit',
                month: '2-digit',
              });
              return (
                <View
                  key={day.date}
                  style={styles.weatherCard}
                  accessible
                  accessibilityLabel={`${weekday} ${dayMonth}: ${info.label}, ${day.maxTemp} bis ${day.minTemp} Grad`}
                >
                  <Text style={styles.weatherWeekday}>{weekday}</Text>
                  <Text style={styles.weatherDate}>{dayMonth}</Text>
                  <Icon name={info.icon} size={26} color={theme.colors.travelText} />
                  <Text style={styles.weatherMaxTemp}>{day.maxTemp}°</Text>
                  <Text style={styles.weatherMinTemp}>{day.minTemp}°</Text>
                </View>
              );
            })}
          </ScrollView>
          <Text style={[ui.hint, styles.forecastNote]}>
            {forecastPlace ? `Vorhersage für ${forecastPlace}` : 'Vorhersage'}
            {forecast.length < dayCount ? ` · ${forecast.length} von ${dayCount} Reisetagen verfügbar` : ''}
          </Text>
        </>
      ) : (
        <Text style={ui.muted}>Für diesen Zeitraum liegt keine Vorhersage vor.</Text>
      )}

      <Text style={ui.label}>
        Outfits für diese Reise{trip.outfitIds.length > 0 ? ` (${selectedOutfitRows.length})` : ''}
      </Text>
      {visibleOutfitRows.length === 0 && !suggestions && (
        <Text style={[ui.muted, styles.sectionIntro]}>
          Noch keine Outfits geplant. Die Teile der gewählten Outfits landen automatisch auf der
          Packliste.
        </Text>
      )}
      {visibleOutfitRows.map(({ outfit, outfitItems, selected }) => (
        <SelectableOutfitCard
          key={outfit.id}
          name={outfit.name}
          items={outfitItems}
          selected={selected}
          onPress={() => toggleOutfit(outfit.id)}
        />
      ))}

      {suggestions ? (
        suggestions.length === 0 ? (
          <Text style={ui.muted}>
            Für einen Vorschlag fehlen passende Kleidungsstücke. Füge z. B. Oberteile, Hosen und
            Schuhe hinzu – Teile in der Wäsche werden nicht berücksichtigt.
          </Text>
        ) : (
          <View style={styles.suggestionBox}>
            <Text style={styles.suggestionTitle}>
              Vorschlag: {suggestions.length} Look{suggestions.length === 1 ? '' : 's'}
              {forecast && forecast.length > 0 ? ' passend zum Wetter vor Ort' : ''}
            </Text>
            {suggestions.map((suggestion, index) => (
              <View key={suggestion.key} style={styles.look}>
                <Text style={styles.lookName}>Look {index + 1}</Text>
                <OutfitItemsRow items={suggestion.items} />
              </View>
            ))}
            <View style={styles.buttonRow}>
              <Button
                label="Neu mischen"
                icon="shuffle"
                variant="secondary"
                size="sm"
                style={styles.flex}
                onPress={suggestLooks}
              />
              <Button
                label="Verwerfen"
                variant="secondary"
                size="sm"
                style={styles.flex}
                onPress={() => setSuggestions(null)}
              />
            </View>
            <Button label="Looks übernehmen" icon="check" variant="travel" onPress={acceptSuggestions} />
          </View>
        )
      ) : (
        <View style={styles.buttonRow}>
          <Button
            label="Looks vorschlagen"
            icon="sparklesOutline"
            variant="secondary"
            size="sm"
            onPress={suggestLooks}
          />
          {otherOutfitCount > 0 && (
            <Button
              label={showAllOutfits ? 'Weniger anzeigen' : `Aus ${otherOutfitCount} weiteren wählen`}
              variant="secondary"
              size="sm"
              onPress={() => setShowAllOutfits((value) => !value)}
            />
          )}
        </View>
      )}

      <Text style={ui.label}>Packliste</Text>
      {progress.total === 0 ? (
        <Text style={[ui.muted, styles.sectionIntro]}>
          Die Packliste ist noch leer. Wähle oben Outfits aus oder ergänze einzelne Teile.
        </Text>
      ) : (
        <View style={styles.packCard}>
          <View style={styles.progressHeader}>
            <Icon
              name={allPacked ? 'checkCircle' : 'suitcase'}
              size={18}
              color={allPacked ? theme.colors.successText : theme.colors.travelText}
            />
            <Text style={styles.progressText}>
              {allPacked
                ? 'Alles eingepackt'
                : `${progress.packed} von ${progress.total} Teilen eingepackt`}
            </Text>
            <Button
              label={allPacked ? 'Zurücksetzen' : 'Alle abhaken'}
              variant="ghost"
              size="sm"
              onPress={handleToggleAll}
            />
          </View>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.barFill,
                allPacked && styles.barFillDone,
                { width: `${(progress.packed / progress.total) * 100}%` },
              ]}
            />
          </View>
          {packingList.map((entry) => (
            <PackingRow
              key={entry.item.id}
              entry={entry}
              onToggle={() => togglePacked(entry)}
              onRemove={() => removeItemFromTrip(trip.id, entry.item.id)}
            />
          ))}
        </View>
      )}
      <Button
        label="Einzelne Teile ergänzen"
        icon="add"
        variant="secondary"
        size="sm"
        style={styles.inlineButton}
        onPress={() =>
          router.push({ pathname: '/pick-items', params: { target: 'trip', tripId: trip.id } })
        }
      />

      <Button
        label="Reise löschen"
        icon="trash"
        variant="dangerOutline"
        onPress={handleDelete}
        style={styles.deleteButton}
      />
    </FormScroll>
  );
}

function PackingRow({
  entry,
  onToggle,
  onRemove,
}: {
  entry: PackingEntry;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const theme = useTheme();
  const styles = useStyles();
  const displayName = getItemDisplayName(entry.item);
  const source = entry.outfitNames.length > 0 ? entry.outfitNames.join(', ') : 'einzeln ergänzt';
  // Nur einzeln ergänzte Teile lassen sich direkt entfernen; Outfit-Teile verschwinden,
  // wenn das Outfit abgewählt wird.
  const removable = entry.manual && entry.outfitNames.length === 0;

  return (
    <View style={styles.packRow}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: entry.packed }}
        accessibilityLabel={`${displayName}, ${source}${
          entry.item.inLaundry ? ', liegt noch in der Wäsche' : ''
        }`}
        style={({ pressed }) => [styles.packToggle, pressed && styles.pressed]}
      >
        <View style={[styles.checkbox, entry.packed && styles.checkboxChecked]}>
          {entry.packed && <Icon name="check" size={16} color={theme.colors.onPrimary} />}
        </View>
        <Image
          source={{ uri: entry.item.imageUri }}
          style={[styles.packImage, entry.packed && styles.packImageDone]}
          contentFit="cover"
          accessibilityIgnoresInvertColors
        />
        <View style={styles.flex}>
          <Text style={[styles.packName, entry.packed && styles.packNameDone]} numberOfLines={1}>
            {displayName}
          </Text>
          {entry.item.inLaundry ? (
            <View style={styles.laundryLine}>
              <Icon name="basketOutline" size={13} color={theme.colors.dangerText} />
              <Text style={styles.laundryText}>liegt noch in der Wäsche</Text>
            </View>
          ) : (
            <Text style={styles.packSource} numberOfLines={1}>
              {source}
            </Text>
          )}
        </View>
      </Pressable>
      {removable && (
        <IconButton
          icon="removeCircle"
          color={theme.colors.textMuted}
          accessibilityLabel={`${displayName} von der Packliste nehmen`}
          onPress={onRemove}
        />
      )}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
  summary: {
    backgroundColor: theme.colors.travelSoft,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
  },
  summaryTitle: {
    fontSize: theme.font.title,
    fontWeight: '800',
    color: theme.colors.text,
  },
  summaryMeta: {
    marginTop: 2,
    fontSize: theme.font.small,
    color: theme.colors.textMuted,
  },
  dateRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm + 4,
  },
  weatherScroll: {
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  weatherCard: {
    width: 66,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    paddingVertical: theme.spacing.sm + 2,
    gap: 2,
  },
  weatherWeekday: {
    fontSize: theme.font.caption,
    fontWeight: '700',
    color: theme.colors.text,
  },
  weatherDate: {
    fontSize: 11,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.xs,
  },
  weatherMaxTemp: {
    marginTop: theme.spacing.xs,
    fontSize: theme.font.body,
    fontWeight: '700',
    color: theme.colors.text,
  },
  weatherMinTemp: {
    fontSize: theme.font.caption,
    color: theme.colors.textMuted,
  },
  forecastNote: {
    marginTop: theme.spacing.sm,
  },
  sectionIntro: {
    marginBottom: theme.spacing.sm + 4,
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  suggestionBox: {
    backgroundColor: theme.colors.travelSoft,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
  },
  suggestionTitle: {
    fontSize: theme.font.body,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  look: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm + 4,
    marginBottom: theme.spacing.sm,
  },
  lookName: {
    fontSize: theme.font.small,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  packCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingBottom: theme.spacing.xs,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    minHeight: 52,
  },
  progressText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.surfaceMuted,
    overflow: 'hidden',
    marginBottom: theme.spacing.xs,
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: theme.colors.travel,
  },
  barFillDone: {
    backgroundColor: theme.colors.success,
  },
  packRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  packToggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm + 4,
    paddingVertical: theme.spacing.sm,
    minHeight: 64,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: theme.colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    borderColor: theme.colors.success,
    backgroundColor: theme.colors.success,
  },
  packImage: {
    width: 38,
    height: 48,
    borderRadius: 8,
    backgroundColor: theme.colors.surfaceMuted,
  },
  packImageDone: {
    opacity: 0.5,
  },
  packName: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
  packNameDone: {
    color: theme.colors.textMuted,
    textDecorationLine: 'line-through',
  },
  packSource: {
    marginTop: 1,
    fontSize: theme.font.caption,
    color: theme.colors.textMuted,
  },
  laundryLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  laundryText: {
    fontSize: theme.font.caption,
    fontWeight: '600',
    color: theme.colors.dangerText,
  },
  inlineButton: {
    alignSelf: 'flex-start',
    marginTop: theme.spacing.sm + 4,
  },
  deleteButton: {
    marginTop: theme.spacing.xl,
  },
}));
