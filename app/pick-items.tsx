import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useCloset } from '../src/context/ClosetContext';
import { ClothingCard } from '../src/components/ClothingCard';
import { theme } from '../src/theme';

type Target = 'laundry' | 'vacation';

export default function PickItemsScreen() {
  const { target } = useLocalSearchParams<{ target: Target }>();
  const { items, addItemsToLaundry, addItemsToVacation } = useCloset();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const isLaundry = target === 'laundry';

  const pickableItems = useMemo(() => {
    return items.filter((item) =>
      isLaundry ? !item.inLaundry : !item.packedForTrip && !item.inLaundry
    );
  }, [items, isLaundry]);

  function toggleSelected(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((i) => i !== id) : [...current, id]
    );
  }

  async function handleConfirm() {
    if (isLaundry) {
      await addItemsToLaundry(selectedIds);
    } else {
      await addItemsToVacation(selectedIds);
    }
    router.back();
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {isLaundry ? 'Kleidung zur Wäsche hinzufügen' : 'Kleidung für den Urlaub hinzufügen'}
      </Text>
      <Text style={styles.subtitle}>Tippe die Kleidungsstücke an, die du hinzufügen möchtest.</Text>

      {pickableItems.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyText}>Keine passenden Kleidungsstücke gefunden.</Text>
        </View>
      ) : (
        <FlatList
          data={pickableItems}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.cardWrap}>
              <ClothingCard
                item={item}
                selected={selectedIds.includes(item.id)}
                onPress={() => toggleSelected(item.id)}
              />
            </View>
          )}
        />
      )}

      <Pressable
        style={[styles.confirmButton, selectedIds.length === 0 && styles.confirmButtonDisabled]}
        onPress={handleConfirm}
        disabled={selectedIds.length === 0}
      >
        <Text style={styles.confirmButtonText}>
          {selectedIds.length > 0
            ? `${selectedIds.length} Kleidungsstück${selectedIds.length > 1 ? 'e' : ''} hinzufügen`
            : 'Kleidungsstücke auswählen'}
        </Text>
      </Pressable>
    </View>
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
  emptyText: {
    color: theme.colors.textMuted,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.text,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
  },
  subtitle: {
    fontSize: 13,
    color: theme.colors.textMuted,
    paddingHorizontal: theme.spacing.md,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  list: {
    padding: theme.spacing.md,
    paddingBottom: 100,
  },
  row: {
    justifyContent: 'space-between',
  },
  cardWrap: {
    width: '47%',
    marginBottom: theme.spacing.md,
  },
  confirmButton: {
    position: 'absolute',
    left: theme.spacing.md,
    right: theme.spacing.md,
    bottom: theme.spacing.lg,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    opacity: 0.5,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
