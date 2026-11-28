import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { DateField } from '../../src/components/DateField';
import { OutfitItemsRow } from '../../src/components/OutfitItemsRow';
import { findOverlappingTrips, toISODate } from '../../src/utils/tripUtils';
import {
  generateOutfitSuggestions,
  isRainyOrSnowyWeatherCode,
  type OutfitSuggestion,
  type WeatherContext,
} from '../../src/utils/outfitGenerator';
import { hapticSuccess } from '../../src/utils/haptics';
import {
  fetchDailyForecast,
  geocodeCity,
  getWeatherInfo,
  isWithinForecastRange,
  type DailyWeather,
} from '../../src/services/weather';
import { theme } from '../../src/theme';
import type { ClothingItem, Outfit, Trip } from '../../src/types';

type WeatherErrorKind = 'range' | 'notfound' | 'error' | null;

export default function TripDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { trips } = useCloset();
  const trip = trips.find((t) => t.id === id);

  if (!trip) {
    return (
      <View style={styles.centered}>
        <Text style={styles.mutedText}>Diese Reise existiert nicht mehr.</Text>
      </View>
    );
  }

  return <TripDetailContent trip={trip} />;
}

function TripDetailContent({ trip }: { trip: Trip }) {
  const { items, visibleItems, outfits, trips, updateTrip, deleteTrip, addOutfits, addItemsToVacation } =
    useCloset();
  const [name, setName] = useState(trip.name);
  const [destination, setDestination] = useState(trip.destination);

  const [forecast, setForecast] = useState<DailyWeather[] | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<WeatherErrorKind>(null);

  const [packingSuggestions, setPackingSuggestions] = useState<OutfitSuggestion[] | null>(null);
  const [packingSaving, setPackingSaving] = useState(false);

  const startDate = new Date(`${trip.startDate}T00:00:00`);
  const endDate = new Date(`${trip.endDate}T00:00:00`);

  const overlapping = useMemo(
    () => findOverlappingTrips(trips, trip.startDate, trip.endDate, trip.id),
    [trips, trip.startDate, trip.endDate, trip.id]
  );

  function itemsForOutfit(itemIds: string[]): ClothingItem[] {
    return itemIds
      .map((itemId) => items.find((it) => it.id === itemId))
      .filter((it): it is ClothingItem => Boolean(it));
  }

  useEffect(() => {
    let cancelled = false;

    async function loadWeather() {
      if (!trip.destination.trim()) {
        setForecast(null);
        setWeatherError(null);
        return;
      }
      if (!isWithinForecastRange(trip.startDate)) {
        setForecast(null);
        setWeatherError('range');
        return;
      }
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const geo = await geocodeCity(trip.destination);
        if (!geo) {
          if (!cancelled) setWeatherError('notfound');
          return;
        }
        const days = await fetchDailyForecast(geo.lat, geo.lon, trip.startDate, trip.endDate);
        if (!cancelled) setForecast(days);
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
  }, [trip.destination, trip.startDate, trip.endDate]);

  function handleDelete() {
    Alert.alert('Reise löschen', 'Möchtest du diese Reise wirklich löschen?', [
      { text: 'Abbrechen', style: 'cancel' },
      {
        text: 'Löschen',
        style: 'destructive',
        onPress: async () => {
          await deleteTrip(trip.id);
          router.back();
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
    const dayCount =
      Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const outfitCount = Math.min(Math.max(dayCount, 1), 6);

    let weatherContext: WeatherContext | undefined;
    if (forecast && forecast.length > 0) {
      const avgMaxTemp =
        forecast.reduce((sum, d) => sum + d.maxTemp, 0) / forecast.length;
      const worstDay =
        forecast.find((d) => isRainyOrSnowyWeatherCode(d.weatherCode)) ??
        forecast.reduce((coldest, d) => (d.maxTemp < coldest.maxTemp ? d : coldest), forecast[0]);
      weatherContext = { maxTemp: avgMaxTemp, weatherCode: worstDay.weatherCode };
    }

    const suggestions = generateOutfitSuggestions(visibleItems, outfitCount, weatherContext);
    setPackingSuggestions(suggestions);
  }

  async function acceptPackingSuggestions() {
    if (!packingSuggestions || packingSuggestions.length === 0) return;
    setPackingSaving(true);
    try {
      const newOutfitIds = await addOutfits(
        packingSuggestions.map((suggestion, index) => ({
          itemIds: suggestion.items.map((it) => it.id),
          name: `${trip.name} – Look ${index + 1}`,
        }))
      );
      const allItemIds = [
        ...new Set(packingSuggestions.flatMap((s) => s.items.map((it) => it.id))),
      ];
      await addItemsToVacation(allItemIds);
      await updateTrip(trip.id, { outfitIds: [...trip.outfitIds, ...newOutfitIds] });
      setPackingSuggestions(null);
      hapticSuccess();
    } finally {
      setPackingSaving(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {overlapping.length > 0 && (
        <View style={styles.warning}>
          <Text style={styles.warningText}>
            ⚠️ Überschneidet sich mit „{overlapping.map((t) => t.name).join(', ')}"
          </Text>
        </View>
      )}

      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        onBlur={() => updateTrip(trip.id, { name: name.trim() || trip.name })}
        placeholderTextColor={theme.colors.textMuted}
      />

      <Text style={styles.label}>Ziel (für Wettervorhersage)</Text>
      <TextInput
        style={styles.input}
        value={destination}
        onChangeText={setDestination}
        onBlur={() => updateTrip(trip.id, { destination: destination.trim() })}
        placeholder="z. B. Rom"
        placeholderTextColor={theme.colors.textMuted}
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

      <Text style={styles.label}>Wettervorhersage</Text>
      {weatherLoading && <Text style={styles.mutedText}>Lade Wettervorhersage…</Text>}
      {!weatherLoading && weatherError === 'range' && (
        <Text style={styles.mutedText}>
          Wettervorhersage erst ab ca. 15 Tage vor Reisebeginn verfügbar.
        </Text>
      )}
      {!weatherLoading && weatherError === 'notfound' && (
        <Text style={styles.mutedText}>Ort „{trip.destination}" nicht gefunden.</Text>
      )}
      {!weatherLoading && weatherError === 'error' && (
        <Text style={styles.mutedText}>Wettervorhersage konnte nicht geladen werden.</Text>
      )}
      {!weatherLoading && !trip.destination.trim() && (
        <Text style={styles.mutedText}>Gib ein Ziel ein, um die Wettervorhersage zu sehen.</Text>
      )}
      {!weatherLoading && forecast && forecast.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.weatherScroll}
        >
          {forecast.map((day) => {
            const info = getWeatherInfo(day.weatherCode);
            const dateObj = new Date(`${day.date}T00:00:00`);
            const weekday = dateObj.toLocaleDateString('de-DE', { weekday: 'short' });
            const dayMonth = dateObj.toLocaleDateString('de-DE', {
              day: '2-digit',
              month: '2-digit',
            });
            return (
              <View key={day.date} style={styles.weatherCard}>
                <Text style={styles.weatherWeekday}>{weekday}</Text>
                <Text style={styles.weatherDate}>{dayMonth}</Text>
                <Text style={styles.weatherIcon}>{info.icon}</Text>
                <Text style={styles.weatherMaxTemp}>{day.maxTemp}°</Text>
                <Text style={styles.weatherMinTemp}>{day.minTemp}°</Text>
              </View>
            );
          })}
        </ScrollView>
      )}

      <Text style={styles.label}>Packliste</Text>
      {!packingSuggestions ? (
        <Pressable style={styles.packButton} onPress={generatePackingSuggestions}>
          <Text style={styles.packButtonText}>📦 Packliste automatisch vorschlagen</Text>
        </Pressable>
      ) : packingSuggestions.length === 0 ? (
        <Text style={styles.mutedText}>
          Nicht genug Kleidungsstücke für einen Vorschlag. Füge z. B. Oberteile, Hosen und
          Schuhe hinzu.
        </Text>
      ) : (
        <View>
          <Text style={styles.mutedText}>
            Vorschlag für {packingSuggestions.length} Look
            {packingSuggestions.length === 1 ? '' : 's'}
            {forecast && forecast.length > 0 ? ' · berücksichtigt das Wetter vor Ort' : ''}
          </Text>
          {packingSuggestions.map((suggestion, index) => (
            <View key={suggestion.key} style={styles.outfitCard}>
              <Text style={styles.outfitName}>Look {index + 1}</Text>
              <OutfitItemsRow items={suggestion.items} />
            </View>
          ))}
          <View style={styles.packActionsRow}>
            <Pressable
              style={styles.packSecondaryButton}
              onPress={generatePackingSuggestions}
              disabled={packingSaving}
            >
              <Text style={styles.packSecondaryButtonText}>🔀 Neu vorschlagen</Text>
            </Pressable>
            <Pressable
              style={styles.packSecondaryButton}
              onPress={() => setPackingSuggestions(null)}
              disabled={packingSaving}
            >
              <Text style={styles.packSecondaryButtonText}>Verwerfen</Text>
            </Pressable>
          </View>
          <Pressable
            style={[styles.packButton, packingSaving && styles.packButtonDisabled]}
            onPress={acceptPackingSuggestions}
            disabled={packingSaving}
          >
            <Text style={styles.packButtonText}>
              {packingSaving ? 'Speichert…' : '✅ Übernehmen & einpacken'}
            </Text>
          </Pressable>
        </View>
      )}

      <Text style={styles.label}>Outfits für diese Reise</Text>
      {outfits.length === 0 ? (
        <Text style={styles.mutedText}>Noch keine gespeicherten Outfits vorhanden.</Text>
      ) : (
        outfits.map((outfit: Outfit) => {
          const selected = trip.outfitIds.includes(outfit.id);
          const outfitItems = itemsForOutfit(outfit.itemIds);
          if (outfitItems.length === 0) return null;
          const hasLaundryItem = outfitItems.some((it) => it.inLaundry);
          return (
            <Pressable
              key={outfit.id}
              style={[styles.outfitCard, selected && styles.outfitCardSelected]}
              onPress={() => toggleOutfit(outfit.id)}
            >
              {outfit.name ? <Text style={styles.outfitName}>{outfit.name}</Text> : null}
              {hasLaundryItem && (
                <Text style={styles.laundryHint}>🧺 Ein Teil ist in der Wäsche</Text>
              )}
              <OutfitItemsRow items={outfitItems} />
            </Pressable>
          );
        })
      )}

      <Pressable style={styles.deleteButton} onPress={handleDelete}>
        <Text style={styles.deleteButtonText}>Reise löschen</Text>
      </Pressable>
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
    paddingHorizontal: theme.spacing.xl,
  },
  mutedText: {
    color: theme.colors.textMuted,
    fontSize: 13,
  },
  content: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  warning: {
    backgroundColor: '#FCE9E7',
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  warningText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.danger,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontSize: 15,
    color: theme.colors.text,
  },
  dateRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  dateCol: {
    flex: 1,
  },
  weatherScroll: {
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  weatherCard: {
    width: 84,
    alignItems: 'center',
    backgroundColor: theme.colors.travel,
    borderRadius: theme.radius.lg,
    paddingVertical: theme.spacing.md,
  },
  weatherWeekday: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  weatherDate: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    marginBottom: theme.spacing.xs,
  },
  weatherIcon: {
    fontSize: 26,
    marginBottom: theme.spacing.xs,
  },
  weatherMaxTemp: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  weatherMinTemp: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13,
  },
  outfitCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  outfitCardSelected: {
    borderColor: theme.colors.primary,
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
  packButton: {
    backgroundColor: theme.colors.travel,
    borderRadius: theme.radius.pill,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm,
  },
  packButtonDisabled: {
    opacity: 0.6,
  },
  packButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  packActionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  packSecondaryButton: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
  },
  packSecondaryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text,
  },
  deleteButton: {
    marginTop: theme.spacing.xl,
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
  },
  deleteButtonText: {
    color: theme.colors.danger,
    fontWeight: '600',
    fontSize: 15,
  },
});
