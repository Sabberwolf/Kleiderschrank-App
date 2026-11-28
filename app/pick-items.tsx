import { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useCloset } from '../src/context/ClosetContext';
import { ClothingCard } from '../src/components/ClothingCard';
import { theme } from '../src/theme';
import { BottomBar } from '../src/ui/BottomBar';
import { Button } from '../src/ui/Button';
import { EmptyState } from '../src/ui/EmptyState';
import { ui } from '../src/ui/styles';
import { hapticSelect, hapticSuccess } from '../src/utils/haptics';
import type { ClothingItem } from '../src/types';

type Target = 'laundry' | 'vacation';

const TARGETS: Record<Target, { title: string; emptyText: string }> = {
  laundry: {
    title: 'Was kommt in die Wäsche?',
    emptyText: 'Alle Kleidungsstücke liegen bereits in der Wäsche.',
  },
  vacation: {
    title: 'Was kommt in den Koffer?',
    emptyText: 'Es gibt keine Kleidungsstücke mehr, die eingepackt werden könnten.',
  },
};

function goBack() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}

export default function PickItemsScreen() {
  const params = useLocalSearchParams<{ target?: string }>();
  // Der Parameter kann auch von außen (Deep Link) kommen - nur bekannte Werte akzeptieren.
  const target: Target | null =
    params.target === 'laundry' || params.target === 'vacation' ? params.target : null;
  const { items, addItemsToLaundry, addItemsToVacation } = useCloset();
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());

  const pickableItems = useMemo(() => {
    if (target === 'laundry') return items.filter((item) => !item.inLaundry);
    if (target === 'vacation') {
      return items.filter((item) => !item.packedForTrip && !item.inLaundry);
    }
    return [];
  }, [items, target]);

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
    if (target === 'laundry') {
      addItemsToLaundry(selectedPickableIds);
    } else if (target === 'vacation') {
      addItemsToVacation(selectedPickableIds);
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
    [selectedIds, toggleSelected]
  );

  if (!target) {
    return (
      <View style={ui.screen}>
        <EmptyState
          icon="🤔"
          title="Unbekanntes Ziel"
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
          icon="👚"
          title="Nichts zur Auswahl"
          description={TARGETS[target].emptyText}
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
              <Text style={ui.sectionTitle}>{TARGETS[target].title}</Text>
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
                  target === 'laundry' ? 'in die Wäsche' : 'einpacken'
                }`
              : 'Wähle mindestens ein Teil aus'
          }
          variant={target === 'vacation' ? 'travel' : 'primary'}
          onPress={handleConfirm}
          disabled={selectedCount === 0}
        />
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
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
});
