import { useCallback, useMemo, useState } from 'react';
import { FlatList, ScrollView, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCloset } from '../src/context/ClosetContext';
import { CATEGORIES } from '../src/data/categories';
import { COLOR_PALETTE } from '../src/data/colors';
import { getSubcategoriesInUse } from '../src/data/subcategories';
import { ClothingCard } from '../src/components/ClothingCard';
import { CategoryChip } from '../src/components/CategoryChip';
import { ColorSwatch } from '../src/components/ColorSwatch';
import { OutfitItemsRow } from '../src/components/OutfitItemsRow';
import { makeStyles } from '../src/theme';
import { BottomBar } from '../src/ui/BottomBar';
import { Button } from '../src/ui/Button';
import { EmptyState } from '../src/ui/EmptyState';
import { useUi } from '../src/ui/styles';
import { TextField } from '../src/ui/TextField';
import { hapticSelect, hapticSuccess } from '../src/utils/haptics';
import { LIMITS } from '../src/utils/validation';
import type { ClothingCategory, ClothingItem } from '../src/types';

export default function CreateOutfitScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { items, itemsById, outfitsById, addOutfit, updateOutfit } = useCloset();
  const styles = useStyles();
  const ui = useUi();
  // Mit `id` wird ein bestehendes Outfit bearbeitet, sonst ein neues angelegt.
  const editing = typeof id === 'string' ? outfitsById.get(id) : undefined;
  const [name, setName] = useState(editing?.name ?? '');
  const [selectedIds, setSelectedIds] = useState<string[]>(editing?.itemIds ?? []);
  const [activeCategory, setActiveCategory] = useState<ClothingCategory | 'alle'>('alle');
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);
  const [activeColorId, setActiveColorId] = useState<string | null>(null);

  function selectCategory(cat: ClothingCategory | 'alle') {
    setActiveCategory(cat);
    setActiveSubcategory(null);
  }

  const toggleSelected = useCallback((id: string) => {
    hapticSelect();
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((i) => i !== id) : [...current, id]
    );
  }, []);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (activeCategory !== 'alle' && item.category !== activeCategory) return false;
      if (activeSubcategory && item.subcategory !== activeSubcategory) return false;
      if (activeColorId && !item.colorIds.includes(activeColorId)) return false;
      return true;
    });
  }, [items, activeCategory, activeSubcategory, activeColorId]);

  // Über alle Teile auflösen, damit die Vorschau stabil bleibt, auch wenn ein gewähltes
  // Teil zwischenzeitlich in die Wäsche wandert oder gelöscht wird.
  const selectedItems = useMemo<ClothingItem[]>(
    () =>
      selectedIds
        .map((id) => itemsById.get(id))
        .filter((it): it is ClothingItem => it !== undefined),
    [selectedIds, itemsById]
  );
  const selectedCount = selectedItems.length;

  function handleSave() {
    if (selectedCount === 0) return;
    const itemIds = selectedItems.map((it) => it.id);
    if (editing) {
      updateOutfit(editing.id, { name, itemIds });
    } else {
      addOutfit(itemIds, name);
    }
    hapticSuccess();
    router.back();
  }

  const renderItem = useCallback(
    ({ item }: { item: ClothingItem }) => (
      <View style={ui.gridCell}>
        <ClothingCard
          item={item}
          selectable
          selected={selectedIds.includes(item.id)}
          onPress={() => toggleSelected(item.id)}
        />
      </View>
    ),
    [ui, selectedIds, toggleSelected]
  );

  if (items.length === 0) {
    return (
      <View style={ui.screen}>
        <EmptyState
          icon="shirtOutline"
          title="Keine Kleidung verfügbar"
          description="Für ein Outfit brauchst du zuerst ein paar Kleidungsstücke im Schrank."
          actionLabel="Kleidungsstück hinzufügen"
          onAction={() => router.replace('/add-item')}
        />
      </View>
    );
  }

  return (
    <View style={ui.screen}>
      <Stack.Screen options={{ title: editing ? 'Outfit bearbeiten' : 'Outfit erstellen' }} />
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={ui.gridRow}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <TextField
              label="Name (optional)"
              value={name}
              onChangeText={setName}
              placeholder="z. B. Business-Look"
              maxLength={LIMITS.name}
              returnKeyType="done"
              style={styles.nameInput}
            />

            {selectedCount > 0 && (
              <>
                <Text style={ui.label}>Dein Outfit ({selectedCount})</Text>
                <View style={ui.card}>
                  <OutfitItemsRow items={selectedItems} />
                </View>
              </>
            )}

            <Text style={ui.label}>Kleidungsstücke auswählen</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <CategoryChip
                label="Alle"
                selected={activeCategory === 'alle'}
                onPress={() => selectCategory('alle')}
              />
              {CATEGORIES.map((cat) => (
                <CategoryChip
                  key={cat.id}
                  label={cat.label}
                  icon={cat.icon}
                  selected={activeCategory === cat.id}
                  onPress={() => selectCategory(cat.id)}
                />
              ))}
            </ScrollView>

            {activeCategory !== 'alle' && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {getSubcategoriesInUse(activeCategory, items).map((sub) => (
                  <CategoryChip
                    key={sub.id}
                    label={sub.label}
                    selected={activeSubcategory === sub.id}
                    onPress={() =>
                      setActiveSubcategory((current) => (current === sub.id ? null : sub.id))
                    }
                  />
                ))}
              </ScrollView>
            )}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.colorContent}
            >
              {COLOR_PALETTE.map((color) => (
                <ColorSwatch
                  key={color.id}
                  color={color}
                  selected={activeColorId === color.id}
                  onPress={() =>
                    setActiveColorId((current) => (current === color.id ? null : color.id))
                  }
                />
              ))}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <Text style={[ui.muted, styles.emptyText]}>
            Keine Kleidungsstücke für diese Filter gefunden.
          </Text>
        }
        renderItem={renderItem}
      />

      <BottomBar>
        <Button
          label={
            selectedCount > 0
              ? `${editing ? 'Änderungen' : 'Outfit'} speichern (${selectedCount} Teil${
                  selectedCount === 1 ? '' : 'e'
                })`
              : 'Wähle mindestens ein Teil aus'
          }
          onPress={handleSave}
          disabled={selectedCount === 0}
        />
      </BottomBar>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  list: {
    padding: theme.spacing.md,
    paddingTop: 0,
    paddingBottom: theme.spacing.lg,
  },
  nameInput: {
    backgroundColor: theme.colors.surface,
  },
  colorContent: {
    gap: theme.spacing.sm,
    paddingTop: theme.spacing.xs,
    paddingBottom: theme.spacing.md,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: theme.spacing.lg,
  },
}));
