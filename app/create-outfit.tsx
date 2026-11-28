import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../src/context/ClosetContext';
import { CATEGORIES } from '../src/data/categories';
import { COLOR_PALETTE } from '../src/data/colors';
import { getSubcategories } from '../src/data/subcategories';
import { ClothingCard } from '../src/components/ClothingCard';
import { CategoryChip } from '../src/components/CategoryChip';
import { ColorSwatch } from '../src/components/ColorSwatch';
import { OutfitItemsRow } from '../src/components/OutfitItemsRow';
import { theme } from '../src/theme';
import type { ClothingCategory, ClothingItem } from '../src/types';

export default function CreateOutfitScreen() {
  const { visibleItems, addOutfit } = useCloset();
  const [name, setName] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<ClothingCategory | 'alle'>('alle');
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);
  const [activeColorId, setActiveColorId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function selectCategory(cat: ClothingCategory | 'alle') {
    setActiveCategory(cat);
    setActiveSubcategory(null);
  }

  function toggleSelected(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((i) => i !== id) : [...current, id]
    );
  }

  const filtered = useMemo(() => {
    return visibleItems.filter((item) => {
      if (activeCategory !== 'alle' && item.category !== activeCategory) return false;
      if (activeSubcategory && item.subcategory !== activeSubcategory) return false;
      if (activeColorId && !item.colorIds.includes(activeColorId)) return false;
      return true;
    });
  }, [visibleItems, activeCategory, activeSubcategory, activeColorId]);

  const selectedItems = useMemo<ClothingItem[]>(
    () =>
      selectedIds
        .map((id) => visibleItems.find((it) => it.id === id))
        .filter((it): it is ClothingItem => Boolean(it)),
    [selectedIds, visibleItems]
  );

  async function handleSave() {
    if (selectedIds.length === 0) return;
    setIsSaving(true);
    try {
      await addOutfit(selectedIds, name.trim() || undefined);
      router.back();
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            <Text style={styles.label}>Name (optional)</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="z. B. Business-Look"
              placeholderTextColor={theme.colors.textMuted}
            />

            {selectedItems.length > 0 && (
              <>
                <Text style={styles.label}>Vorschau ({selectedItems.length})</Text>
                <View style={styles.previewCard}>
                  <OutfitItemsRow items={selectedItems} />
                </View>
              </>
            )}

            <Text style={styles.label}>Kategorie</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipContent}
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

            {activeCategory !== 'alle' && getSubcategories(activeCategory).length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipContent}
              >
                {getSubcategories(activeCategory).map((sub) => (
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

            <Text style={styles.label}>Kleidungsstücke auswählen</Text>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>Keine Kleidungsstücke für diese Filter gefunden.</Text>
        }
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

      <Pressable
        style={[
          styles.saveButton,
          (selectedIds.length === 0 || isSaving) && styles.saveButtonDisabled,
        ]}
        onPress={handleSave}
        disabled={selectedIds.length === 0 || isSaving}
      >
        <Text style={styles.saveButtonText}>
          {isSaving
            ? 'Speichert…'
            : `Outfit speichern${selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}`}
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
  previewCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
  },
  chipContent: {
    paddingBottom: theme.spacing.xs,
  },
  colorContent: {
    gap: theme.spacing.sm,
    alignItems: 'center',
    paddingBottom: theme.spacing.sm,
  },
  emptyText: {
    color: theme.colors.textMuted,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
    marginTop: theme.spacing.lg,
  },
  saveButton: {
    position: 'absolute',
    left: theme.spacing.md,
    right: theme.spacing.md,
    bottom: theme.spacing.lg,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
