import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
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
import { hapticSuccess } from '../../src/utils/haptics';
import { LIMITS } from '../../src/utils/validation';
import {
  fetchDailyForecast,
  geocodeCity,
  getForecastWindow,
  getWeatherInfo,
  type DailyWeather,
} from '../../src/services/weather';
import { theme } from '../../src/theme';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { FormScroll } from '../../src/ui/FormScroll';
import { ui } from '../../src/ui/styles';
import { TextField } from '../../src/ui/TextField';
import { useToast } from '../../src/ui/Toast';
import type { ClothingItem, Trip } from '../../src/types';

type WeatherErrorKind = 'range' | 'notfound' | 'error' | null;

const MAX_PACKING_LOOKS = 6;

export default function TripDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { trips, isLoading } = useCloset();
  const trip = trips.find((t) => t.id === id);

  if (isLoading) return null;

  if (!trip) {
    return (
      <View style={ui.screen}>
        <EmptyState
          icon="🫥"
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
  const { itemsById, visibleItems, outfits, trips, updateTrip, deleteTrip, addOutfits, addItemsToVacation } =
    useCloset();
  const showToast = useToast();
  const [name, setName] = useState(trip.name);
  const [destination, setDestination] = useState(trip.destination);

  const [forecast, setForecast] = useState<DailyWeather[] | null>(null);
  const [forecastPlace, setForecastPlace] = useState('');
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<WeatherErrorKind>(null);
  const [weatherAttempt, setWeatherAttempt] = useState(0);

  const [packingSuggestions, setPackingSuggestions] = useState<OutfitSuggestion[] | null>(null);

  const startDate = parseISODate(trip.startDate);
  const endDate = parseISODate(trip.endDate);
  const dayCount = getTripDayCount(trip);

  const overlapping = useMemo(
    () => findOverlappingTrips(trips, trip.startDate, trip.endDate, trip.id),
    [trips, trip.startDate, trip.endDate, trip.id]
  );

  const selectableOutfits = useMemo(
    () =>
      outfits
        .map((outfit) => ({
          outfit,
          outfitItems: outfit.itemIds
            .map((itemId) => itemsById.get(itemId))
            .filter((it): it is ClothingItem => it !== undefined),
        }))
        .filter((entry) => entry.outfitItems.length > 0),
    [outfits, itemsById]
  );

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
    Alert.alert('Reise löschen', `Möchtest du „${trip.name}“ wirklich löschen?`, [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Löschen',
        style: 'destructive',
        onPress: () => {
          router.back();
          deleteTrip(trip.id);
        },
      },
    ]);
  }

  function toggleOutfit(outfitId: string) {
    const next = trip.outfitIds.includes(outfitId)
      ? trip.outfitIds.filter((o) => o !== outfitId)
      : [...trip.outfitIds, outfitId];
    updateTrip(trip.id, { outfitIds: next });
  }

  function generatePackingSuggestions() {
    const outfitCount = Math.min(dayCount, MAX_PACKING_LOOKS);

    let weatherContext: WeatherContext | undefined;
    if (forecast && forecast.length > 0) {
      const avgMaxTemp = forecast.reduce((sum, d) => sum + d.maxTemp, 0) / forecast.length;
      const worstDay =
        forecast.find((d) => isRainyOrSnowyWeatherCode(d.weatherCode)) ??
        forecast.reduce((coldest, d) => (d.maxTemp < coldest.maxTemp ? d : coldest), forecast[0]);
      weatherContext = { maxTemp: avgMaxTemp, weatherCode: worstDay.weatherCode };
    }

    setPackingSuggestions(generateOutfitSuggestions(visibleItems, outfitCount, weatherContext));
  }

  function acceptPackingSuggestions() {
    if (!packingSuggestions || packingSuggestions.length === 0) return;
    const newOutfitIds = addOutfits(
      packingSuggestions.map((suggestion, index) => ({
        itemIds: suggestion.items.map((it) => it.id),
        name: `${trip.name} – Look ${index + 1}`.slice(0, LIMITS.name),
      }))
    );
    const allItemIds = [
      ...new Set(packingSuggestions.flatMap((s) => s.items.map((it) => it.id))),
    ];
    addItemsToVacation(allItemIds);
    updateTrip(trip.id, { outfitIds: [...trip.outfitIds, ...newOutfitIds] });
    setPackingSuggestions(null);
    hapticSuccess();
    showToast(
      `${newOutfitIds.length} Look${newOutfitIds.length === 1 ? '' : 's'} übernommen, ${
        allItemIds.length
      } Teile eingepackt`
    );
  }

  return (
    <FormScroll>
      <View style={styles.summary}>
        <Text style={styles.summaryTitle} numberOfLines={2}>
          🧳 {trip.name}
        </Text>
        <Text style={styles.summaryMeta}>
          {dayCount} Tag{dayCount === 1 ? '' : 'e'} · {describeTripTiming(trip)}
        </Text>
      </View>

      {overlapping.length > 0 && (
        <View style={ui.warningBox}>
          <Text style={ui.warningText}>
            ⚠️ Überschneidet sich mit „{overlapping.map((t) => t.name).join('“, „')}“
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
        <View style={styles.dateCol}>
          <DateField
            label="Von"
            value={startDate}
            onChange={(d) => updateTrip(trip.id, { startDate: toISODate(d) })}
          />
        </View>
        <View style={styles.dateCol}>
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
          <ActivityIndicator color={theme.colors.travel} />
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
                  <Text style={styles.weatherIcon}>{info.icon}</Text>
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

      <Text style={ui.label}>Packliste</Text>
      {!packingSuggestions ? (
        <Button
          label="Packliste vorschlagen"
          icon="📦"
          variant="travel"
          onPress={generatePackingSuggestions}
        />
      ) : packingSuggestions.length === 0 ? (
        <Text style={ui.muted}>
          Für einen Vorschlag fehlen passende Kleidungsstücke. Füge z. B. Oberteile, Hosen und
          Schuhe hinzu – Teile in der Wäsche werden nicht berücksichtigt.
        </Text>
      ) : (
        <View>
          <Text style={[ui.muted, styles.packIntro]}>
            Vorschlag für {packingSuggestions.length} Look
            {packingSuggestions.length === 1 ? '' : 's'}
            {forecast && forecast.length > 0 ? ' · abgestimmt auf das Wetter vor Ort' : ''}
          </Text>
          {packingSuggestions.map((suggestion, index) => (
            <View key={suggestion.key} style={[ui.card, styles.lookCard]}>
              <Text style={styles.lookName}>Look {index + 1}</Text>
              <OutfitItemsRow items={suggestion.items} />
            </View>
          ))}
          <View style={styles.packActionsRow}>
            <Button
              label="Neu vorschlagen"
              icon="🔀"
              variant="secondary"
              size="sm"
              style={styles.flex}
              onPress={generatePackingSuggestions}
            />
            <Button
              label="Verwerfen"
              variant="secondary"
              size="sm"
              style={styles.flex}
              onPress={() => setPackingSuggestions(null)}
            />
          </View>
          <Button
            label="Übernehmen & einpacken"
            icon="✅"
            variant="travel"
            onPress={acceptPackingSuggestions}
          />
        </View>
      )}

      <Text style={ui.label}>
        Outfits für diese Reise{trip.outfitIds.length > 0 ? ` (${trip.outfitIds.length})` : ''}
      </Text>
      {selectableOutfits.length === 0 ? (
        <Text style={ui.muted}>
          Noch keine gespeicherten Outfits vorhanden. Lass dir oben eine Packliste vorschlagen
          oder erstelle Outfits im Tab „Outfits“.
        </Text>
      ) : (
        selectableOutfits.map(({ outfit, outfitItems }) => (
          <SelectableOutfitCard
            key={outfit.id}
            name={outfit.name}
            items={outfitItems}
            selected={trip.outfitIds.includes(outfit.id)}
            onPress={() => toggleOutfit(outfit.id)}
          />
        ))
      )}

      <Button
        label="Reise löschen"
        variant="dangerOutline"
        onPress={handleDelete}
        style={styles.deleteButton}
      />
    </FormScroll>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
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
  dateCol: {
    flex: 1,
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
  weatherIcon: {
    fontSize: 24,
    marginBottom: theme.spacing.xs,
  },
  weatherMaxTemp: {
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
  packIntro: {
    marginBottom: theme.spacing.sm + 4,
  },
  lookCard: {
    marginBottom: theme.spacing.sm + 4,
  },
  lookName: {
    fontSize: theme.font.small,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  packActionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  deleteButton: {
    marginTop: theme.spacing.xl,
  },
});
