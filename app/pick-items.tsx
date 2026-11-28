import { useCallback, useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useCloset } from '../src/context/ClosetContext';
import { ClothingCard } from '../src/components/ClothingCard';
import { makeStyles } from '../src/theme';
import { BottomBar } from '../src/ui/BottomBar';
import { Button } from '../src/ui/Button';
import { EmptyState } from '../src/ui/EmptyState';
import { useUi } from '../src/ui/styles';
import { hapticSelect, hapticSuccess } from '../src/utils/haptics';
import { buildPackingList } from '../src/utils/packing';
import type { ClothingItem } from '../src/types';

function goBack() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}

/**
 * Auswahl mehrerer Kleidungsstücke – entweder für den Wäschekorb (`target=laundry`) oder
 * für die Packliste einer Reise (`target=trip&tripId=…`).
 */
export default function PickItemsScreen() {
  const params = useLocalSearchParams<{ target?: string; tripId?: string }>();
  const { items, trips, outfitsById, itemsById, addItemsToLaundry, addItemsToTrip } = useCloset();
  const styles = useStyles();
  const ui = useUi();
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());

  // Die Parameter können auch von außen (Deep Link) kommen - nur bekannte Werte akzeptieren.
  const trip =
    params.target === 'trip' ? trips.find((candidate) => candidate.id === params.tripId) : undefined;
  const mode: 'laundry' | 'trip' | null =
    params.target === 'laundry' ? 'laundry' : trip ? 'trip' : null;

  const pickableItems = useMemo(() => {
    if (mode === 'laundry') return items.filter((item) => !item.inLaundry);
    if (mode === 'trip' && trip) {
      const onList = new Set(
        buildPackingList(trip, outfitsById, itemsById).map((entry) => entry.item.id)
      );
      return items.filter((item) => !onList.has(item.id));
    }
    return [];
  }, [mode, trip, items, outfitsById, itemsById]);

  const selectedPickableIds = useMemo(
    () => pickableItems.filter((item) => selectedIds.has(item.id)).map((item) => item.id),
    [pickableItems, selectedIds]
  );
  const selectedCount = selectedPickableIds.length;
  const allSelected = pickableItems.length > 0 && selectedCount === pickableItems.length;

  const toggleSelected = useCallback((id: string) => {
    hapticSelect();
    setSelectedIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  function handleConfirm() {
    if (selectedCount === 0) return;
    if (mode === 'laundry') {
      addItemsToLaundry(selectedPickableIds);
    } else if (mode === 'trip' && trip) {
      addItemsToTrip(trip.id, selectedPickableIds);
    }
    hapticSuccess();
    goBack();
  }

  const renderItem = useCallback(
    ({ item }: { item: ClothingItem }) => (
      <View style={ui.gridCell}>
        <ClothingCard
          item={item}
          selectable
          selected={selectedIds.has(item.id)}
          onPress={() => toggleSelected(item.id)}
        />
      </View>
    ),
    [ui, selectedIds, toggleSelected]
  );

  if (!mode) {
    return (
      <View style={ui.screen}>
        <EmptyState
          icon="help"
          title="Auswahl nicht möglich"
          description="Diese Auswahl kann so nicht geöffnet werden."
          actionLabel="Zurück"
          onAction={goBack}
        />
      </View>
    );
  }

  if (pickableItems.length === 0) {
    return (
      <View style={ui.screen}>
        <EmptyState
          icon="shirtOutline"
          title="Nichts zur Auswahl"
          description={
            mode === 'laundry'
              ? 'Alle Kleidungsstücke liegen bereits in der Wäsche.'
              : 'Alle deine Kleidungsstücke stehen schon auf dieser Packliste.'
          }
          actionLabel="Zurück"
          onAction={goBack}
        />
      </View>
    );
  }

  return (
    <View style={ui.screen}>
      <FlatList
        data={pickableItems}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={ui.gridRow}
        contentContainerStyle={styles.list}
        renderItem={renderItem}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={ui.sectionTitle}>
                {mode === 'laundry' ? 'Was kommt in die Wäsche?' : `Packliste „${trip?.name}“`}
              </Text>
              <Text style={ui.hint}>Tippe die gewünschten Teile an.</Text>
            </View>
            <Button
              label={allSelected ? 'Keine' : 'Alle'}
              variant="secondary"
              size="sm"
              onPress={() =>
                setSelectedIds(allSelected ? new Set() : new Set(pickableItems.map((it) => it.id)))
              }
              accessibilityLabel={allSelected ? 'Auswahl aufheben' : 'Alle auswählen'}
            />
          </View>
        }
      />

      <BottomBar>
        <Button
          label={
            selectedCount > 0
              ? `${selectedCount} Teil${selectedCount === 1 ? '' : 'e'} ${
                  mode === 'laundry' ? 'in die Wäsche' : 'auf die Packliste'
                }`
              : 'Wähle mindestens ein Teil aus'
          }
          variant={mode === 'trip' ? 'travel' : 'primary'}
          onPress={handleConfirm}
          disabled={selectedCount === 0}
        />
      </BottomBar>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  list: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
}));
