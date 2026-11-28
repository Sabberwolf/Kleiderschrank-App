import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../src/context/ClosetContext';
import { DateField } from '../src/components/DateField';
import { OutfitItemsRow } from '../src/components/OutfitItemsRow';
import { findOverlappingTrips, toISODate } from '../src/utils/tripUtils';
import { theme } from '../src/theme';
import type { ClothingItem } from '../src/types';

export default function CreateTripScreen() {
  const { items, outfits, trips, addTrip } = useCloset();
  const [name, setName] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  const [selectedOutfitIds, setSelectedOutfitIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const startISO = toISODate(startDate);
  const endISO = toISODate(endDate > startDate ? endDate : startDate);

  const overlapping = useMemo(
    () => findOverlappingTrips(trips, startISO, endISO),
    [trips, startISO, endISO]
  );

  function toggleOutfit(id: string) {
    setSelectedOutfitIds((current) =>
      current.includes(id) ? current.filter((i) => i !== id) : [...current, id]
    );
  }

  function itemsForOutfit(itemIds: string[]): ClothingItem[] {
    return itemIds
      .map((id) => items.find((it) => it.id === id))
      .filter((it): it is ClothingItem => Boolean(it));
  }

  async function handleSave() {
    if (!name.trim()) return;
    setIsSaving(true);
    try {
      await addTrip({
        name: name.trim(),
        destination: destination.trim(),
        startDate: startISO,
        endDate: endISO,
        outfitIds: selectedOutfitIds,
      });
      router.back();
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Name</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="z. B. Sommerurlaub Italien"
        placeholderTextColor={theme.colors.textMuted}
      />

      <Text style={styles.label}>Ziel (für Wettervorhersage)</Text>
      <TextInput
        style={styles.input}
        value={destination}
        onChangeText={setDestination}
        placeholder="z. B. Rom"
        placeholderTextColor={theme.colors.textMuted}
      />

      <View style={styles.dateRow}>
        <View style={styles.dateCol}>
          <DateField label="Von" value={startDate} onChange={setStartDate} />
        </View>
        <View style={styles.dateCol}>
          <DateField label="Bis" value={endDate} onChange={setEndDate} minimumDate={startDate} />
        </View>
      </View>

      {overlapping.length > 0 && (
        <View style={styles.warning}>
          <Text style={styles.warningText}>
            ⚠️ Überschneidet sich mit „{overlapping.map((t) => t.name).join(', ')}"
          </Text>
        </View>
      )}

      <Text style={styles.label}>Outfits für diese Reise (optional)</Text>
      {outfits.length === 0 ? (
        <Text style={styles.emptyText}>
          Noch keine gespeicherten Outfits. Du kannst sie später in dieser Reise ergänzen.
        </Text>
      ) : (
        outfits.map((outfit) => {
          const selected = selectedOutfitIds.includes(outfit.id);
          const outfitItems = itemsForOutfit(outfit.itemIds);
          if (outfitItems.length === 0) return null;
          return (
            <Pressable
              key={outfit.id}
              style={[styles.outfitCard, selected && styles.outfitCardSelected]}
              onPress={() => toggleOutfit(outfit.id)}
            >
              {outfit.name ? <Text style={styles.outfitName}>{outfit.name}</Text> : null}
              <OutfitItemsRow items={outfitItems} />
            </Pressable>
          );
        })
      )}

      <Pressable
        style={[styles.saveButton, (!name.trim() || isSaving) && styles.saveButtonDisabled]}
        onPress={handleSave}
        disabled={!name.trim() || isSaving}
      >
        <Text style={styles.saveButtonText}>{isSaving ? 'Speichert…' : 'Reise speichern'}</Text>
      </Pressable>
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
  warning: {
    marginTop: theme.spacing.md,
    backgroundColor: '#FCE9E7',
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm,
  },
  warningText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.danger,
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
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
  saveButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    marginTop: theme.spacing.lg,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
});
