import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../src/context/ClosetContext';
import { DateField } from '../src/components/DateField';
import { SelectableOutfitCard } from '../src/components/SelectableOutfitCard';
import { findOverlappingTrips, getTripDayCount, toISODate } from '../src/utils/tripUtils';
import { hapticSuccess } from '../src/utils/haptics';
import { LIMITS } from '../src/utils/validation';
import { makeStyles, useTheme } from '../src/theme';
import { Button } from '../src/ui/Button';
import { FormScroll } from '../src/ui/FormScroll';
import { Icon } from '../src/ui/Icon';
import { useUi } from '../src/ui/styles';
import { TextField } from '../src/ui/TextField';
import type { ClothingItem } from '../src/types';

export default function CreateTripScreen() {
  const { itemsById, outfits, trips, addTrip } = useCloset();
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();
  const [name, setName] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(() => new Date());
  const [endDate, setEndDate] = useState(() => new Date());
  const [selectedOutfitIds, setSelectedOutfitIds] = useState<string[]>([]);

  const startISO = toISODate(startDate);
  const endISO = toISODate(endDate);
  const dayCount = getTripDayCount({ startDate: startISO, endDate: endISO });

  const overlapping = useMemo(
    () => findOverlappingTrips(trips, startISO, endISO),
    [trips, startISO, endISO]
  );

  function handleStartChange(date: Date) {
    setStartDate(date);
    // Das Ende darf nie vor dem Beginn liegen - sonst zeigt das Feld etwas anderes an,
    // als gespeichert würde.
    if (toISODate(date) > toISODate(endDate)) setEndDate(date);
  }

  function handleEndChange(date: Date) {
    setEndDate(toISODate(date) < startISO ? startDate : date);
  }

  function toggleOutfit(id: string) {
    setSelectedOutfitIds((current) =>
      current.includes(id) ? current.filter((i) => i !== id) : [...current, id]
    );
  }

  const selectableOutfits = useMemo(
    () =>
      outfits
        .map((outfit) => ({
          outfit,
          outfitItems: outfit.itemIds
            .map((id) => itemsById.get(id))
            .filter((it): it is ClothingItem => it !== undefined),
        }))
        .filter((entry) => entry.outfitItems.length > 0),
    [outfits, itemsById]
  );

  const canSave = name.trim().length > 0;

  function handleSave() {
    if (!canSave) return;
    addTrip({
      name,
      destination,
      startDate: startISO,
      endDate: endISO,
      outfitIds: selectedOutfitIds,
    });
    hapticSuccess();
    router.back();
  }

  return (
    <FormScroll>
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="z. B. Sommerurlaub Italien"
        maxLength={LIMITS.name}
        returnKeyType="done"
      />

      <TextField
        label="Reiseziel (optional)"
        value={destination}
        onChangeText={setDestination}
        placeholder="z. B. Rom"
        maxLength={LIMITS.city}
        autoCorrect={false}
        returnKeyType="done"
        hint="Für die Wettervorhersage wird der Ortsname an Open-Meteo gesendet."
      />

      <View style={styles.dateRow}>
        <View style={styles.dateCol}>
          <DateField label="Von" value={startDate} onChange={handleStartChange} />
        </View>
        <View style={styles.dateCol}>
          <DateField label="Bis" value={endDate} onChange={handleEndChange} minimumDate={startDate} />
        </View>
      </View>
      <Text style={[ui.hint, styles.dayCount]}>
        {dayCount} Tag{dayCount === 1 ? '' : 'e'} · am Vorabend erinnert dich die App ans Packen.
      </Text>

      {overlapping.length > 0 && (
        <View style={ui.warningBox}>
          <Icon name="warning" size={16} color={theme.colors.dangerText} />
          <Text style={ui.warningText}>
            Überschneidet sich mit „{overlapping.map((t) => t.name).join('“, „')}“
          </Text>
        </View>
      )}

      <Text style={ui.label}>Outfits für diese Reise (optional)</Text>
      {selectableOutfits.length === 0 ? (
        <Text style={ui.muted}>
          Noch keine gespeicherten Outfits. Du kannst sie später in der Reise ergänzen oder dir
          dort passende Looks vorschlagen lassen.
        </Text>
      ) : (
        selectableOutfits.map(({ outfit, outfitItems }) => (
          <SelectableOutfitCard
            key={outfit.id}
            name={outfit.name}
            items={outfitItems}
            selected={selectedOutfitIds.includes(outfit.id)}
            onPress={() => toggleOutfit(outfit.id)}
          />
        ))
      )}

      <Button
        label={canSave ? 'Reise speichern' : 'Gib der Reise einen Namen'}
        variant="travel"
        onPress={handleSave}
        disabled={!canSave}
        style={styles.saveButton}
      />
    </FormScroll>
  );
}

const useStyles = makeStyles((theme) => ({
  dateRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  dateCol: {
    flex: 1,
  },
  dayCount: {
    marginTop: theme.spacing.sm,
  },
  saveButton: {
    marginTop: theme.spacing.xl,
  },
}));
