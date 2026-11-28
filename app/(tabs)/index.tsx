import { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { CATEGORIES, getCategoryById } from '../../src/data/categories';
import { COLOR_PALETTE, getColorById } from '../../src/data/colors';
import { getSubcategories, getSubcategoryLabel } from '../../src/data/subcategories';
import { STYLES, getStyleById } from '../../src/data/styles';
import { ClothingCard } from '../../src/components/ClothingCard';
import { CategoryChip } from '../../src/components/CategoryChip';
import { ColorSwatch } from '../../src/components/ColorSwatch';
import { SwipeableRow } from '../../src/components/SwipeableRow';
import { getWashUrgency } from '../../src/utils/washUrgency';
import { getLastWornAt, getWearCountForItem } from '../../src/utils/wearStats';
import { hapticSelect, hapticSuccess } from '../../src/utils/haptics';
import { theme } from '../../src/theme';
import type { ClothingCategory, ClothingStyle } from '../../src/types';

type SortOption = 'newest' | 'mostWorn' | 'leastRecentlyWorn';

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Neueste zuerst',
  mostWorn: 'Meistgetragen',
  leastRecentlyWorn: 'Lange nicht getragen',
};

export default function ClosetScreen() {
  const {
    items,
    visibleItems,
    wearLog,
    toggleLaundry,
    togglePacked,
    addItemsToLaundry,
    addItemsToVacation,
    deleteItems,
    isLoading,
  } = useCloset();
  const [activeCategory, setActiveCategory] = useState<ClothingCategory | 'alle'>('alle');
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);
  const [activeColorId, setActiveColorId] = useState<string | null>(null);
  const [activeStyle, setActiveStyle] = useState<ClothingStyle | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const activeFilterCount =
    (activeCategory !== 'alle' ? 1 : 0) +
    (activeSubcategory ? 1 : 0) +
    (activeColorId ? 1 : 0) +
    (activeStyle ? 1 : 0);

  function chooseSortOption() {
    Alert.alert('Sortieren nach', undefined, [
      { text: SORT_LABELS.newest, onPress: () => setSortOption('newest') },
      { text: SORT_LABELS.mostWorn, onPress: () => setSortOption('mostWorn') },
      { text: SORT_LABELS.leastRecentlyWorn, onPress: () => setSortOption('leastRecentlyWorn') },
      { text: 'Abbrechen', style: 'cancel' },
    ]);
  }

  function selectCategory(cat: ClothingCategory | 'alle') {
    setActiveCategory(cat);
    setActiveSubcategory(null);
  }

  function resetFilters() {
    setActiveCategory('alle');
    setActiveSubcategory(null);
    setActiveColorId(null);
    setActiveStyle(null);
  }

  function toggleSelected(id: string) {
    hapticSelect();
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((i) => i !== id) : [...current, id]
    );
  }

  function exitSelectMode() {
    setSelectMode(false);
    setSelectedIds([]);
  }

  function handleBulkLaundry() {
    hapticSuccess();
    addItemsToLaundry(selectedIds);
    exitSelectMode();
  }

  function handleBulkVacation() {
    hapticSuccess();
    addItemsToVacation(selectedIds);
    exitSelectMode();
  }

  function handleBulkDelete() {
    Alert.alert(
      'Kleidungsstücke löschen',
      `Möchtest du ${selectedIds.length} Kleidungsstück${selectedIds.length === 1 ? '' : 'e'} wirklich dauerhaft löschen?`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Löschen',
          style: 'destructive',
          onPress: () => {
            hapticSuccess();
            deleteItems(selectedIds);
            exitSelectMode();
          },
        },
      ]
    );
  }

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return visibleItems.filter((item) => {
      if (activeCategory !== 'alle' && item.category !== activeCategory) return false;
      if (activeSubcategory && item.subcategory !== activeSubcategory) return false;
      if (activeColorId && !item.colorIds.includes(activeColorId)) return false;
      if (activeStyle && !item.styles.includes(activeStyle)) return false;
      if (query) {
        const categoryLabel = getCategoryById(item.category).label;
        const subcategoryLabel = getSubcategoryLabel(item.category, item.subcategory) ?? '';
        const haystack = `${item.name} ${categoryLabel} ${subcategoryLabel}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [visibleItems, activeCategory, activeSubcategory, activeColorId, activeStyle, searchQuery]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    if (sortOption === 'mostWorn') {
      copy.sort(
        (a, b) => getWearCountForItem(b.id, wearLog) - getWearCountForItem(a.id, wearLog)
      );
    } else if (sortOption === 'leastRecentlyWorn') {
      copy.sort(
        (a, b) => (getLastWornAt(a.id, wearLog) ?? 0) - (getLastWornAt(b.id, wearLog) ?? 0)
      );
    } else {
      copy.sort((a, b) => b.createdAt - a.createdAt);
    }
    return copy;
  }, [filtered, sortOption, wearLog]);

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <Text style={styles.mutedText}>Lade Kleiderschrank…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        {selectMode ? (
          <>
            <Text style={styles.selectCountText}>
              {selectedIds.length} ausgewählt
            </Text>
            <Pressable style={styles.cancelButton} onPress={exitSelectMode}>
              <Text style={styles.cancelButtonText}>Abbrechen</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.hint}>Nach links wischen: Wäsche / Urlaub</Text>
            <View style={styles.topBarActions}>
              <Pressable style={styles.selectButton} onPress={() => setSelectMode(true)}>
                <Text style={styles.selectButtonText}>Auswählen</Text>
              </Pressable>
              <Pressable style={styles.addButton} onPress={() => router.push('/add-item')}>
                <Text style={styles.addButtonText}>+ Hinzufügen</Text>
              </Pressable>
            </View>
          </>
        )}
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Suchen nach Name, Kategorie, Art …"
            placeholderTextColor={theme.colors.textMuted}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <Pressable
              style={styles.searchClearButton}
              onPress={() => setSearchQuery('')}
              hitSlop={8}
            >
              <Text style={styles.searchClearButtonText}>✕</Text>
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.toolRow}>
        <Pressable style={styles.toolButton} onPress={chooseSortOption}>
          <Text style={styles.toolButtonText} numberOfLines={1}>
            ⇅ {SORT_LABELS[sortOption]}
          </Text>
        </Pressable>
        <Pressable style={styles.toolButton} onPress={() => setFilterModalVisible(true)}>
          <Text style={styles.toolButtonText}>
            🔎 Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Text>
        </Pressable>
      </View>

      {activeFilterCount > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.activeFilterScroll}
          contentContainerStyle={styles.activeFilterContent}
        >
          {activeCategory !== 'alle' && (
            <Pressable
              style={styles.activeFilterChip}
              onPress={() => selectCategory('alle')}
            >
              <Text style={styles.activeFilterChipText}>
                {getCategoryById(activeCategory).label} ✕
              </Text>
            </Pressable>
          )}
          {activeSubcategory && (
            <Pressable
              style={styles.activeFilterChip}
              onPress={() => setActiveSubcategory(null)}
            >
              <Text style={styles.activeFilterChipText}>
                {getSubcategoryLabel(activeCategory as ClothingCategory, activeSubcategory)} ✕
              </Text>
            </Pressable>
          )}
          {activeColorId && (
            <Pressable style={styles.activeFilterChip} onPress={() => setActiveColorId(null)}>
              <Text style={styles.activeFilterChipText}>
                {getColorById(activeColorId)?.label} ✕
              </Text>
            </Pressable>
          )}
          {activeStyle && (
            <Pressable style={styles.activeFilterChip} onPress={() => setActiveStyle(null)}>
              <Text style={styles.activeFilterChipText}>
                {getStyleById(activeStyle)?.label} ✕
              </Text>
            </Pressable>
          )}
          {activeFilterCount > 1 && (
            <Pressable style={styles.resetFilterChip} onPress={resetFilters}>
              <Text style={styles.resetFilterChipText}>Alle zurücksetzen</Text>
            </Pressable>
          )}
        </ScrollView>
      )}

      {sorted.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyText}>
            {items.length === 0
              ? 'Noch keine Kleidungsstücke. Tippe auf "+ Hinzufügen", um loszulegen.'
              : 'Keine Kleidungsstücke für diese Filter gefunden.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[
            styles.list,
            selectMode && selectedIds.length > 0 && styles.listWithActionBar,
          ]}
          renderItem={({ item }) =>
            selectMode ? (
              <View style={styles.cardWrap}>
                <ClothingCard
                  item={item}
                  selected={selectedIds.includes(item.id)}
                  washUrgency={getWashUrgency(item, wearLog)}
                  onPress={() => toggleSelected(item.id)}
                />
              </View>
            ) : (
              <View style={styles.cardWrap}>
                <SwipeableRow
                  actions={[
                    {
                      key: 'laundry',
                      label: 'Wäsche',
                      icon: '🧺',
                      color: theme.colors.danger,
                      onPress: () => toggleLaundry(item.id),
                    },
                    {
                      key: 'vacation',
                      label: 'Urlaub',
                      icon: '🧳',
                      color: theme.colors.travel,
                      onPress: () => togglePacked(item.id),
                    },
                  ]}
                >
                  <ClothingCard
                    item={item}
                    washUrgency={getWashUrgency(item, wearLog)}
                    onPress={() =>
                      router.push({ pathname: '/item/[id]', params: { id: item.id } })
                    }
                  />
                </SwipeableRow>
              </View>
            )
          }
        />
      )}

      {selectMode && selectedIds.length > 0 && (
        <View style={styles.actionBar}>
          <Pressable style={styles.actionBarButton} onPress={handleBulkLaundry}>
            <Text style={styles.actionBarButtonIcon}>🧺</Text>
            <Text style={styles.actionBarButtonText}>Wäsche</Text>
          </Pressable>
          <Pressable style={styles.actionBarButton} onPress={handleBulkVacation}>
            <Text style={styles.actionBarButtonIcon}>🧳</Text>
            <Text style={styles.actionBarButtonText}>Urlaub</Text>
          </Pressable>
          <Pressable style={styles.actionBarButton} onPress={handleBulkDelete}>
            <Text style={styles.actionBarButtonIcon}>🗑️</Text>
            <Text style={[styles.actionBarButtonText, { color: theme.colors.danger }]}>
              Löschen
            </Text>
          </Pressable>
        </View>
      )}

      <Modal
        visible={filterModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filter</Text>
            <Pressable onPress={() => setFilterModalVisible(false)}>
              <Text style={styles.modalDoneText}>Fertig</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Text style={styles.modalLabel}>Kategorie</Text>
            <View style={styles.wrapRow}>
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
            </View>

            {activeCategory !== 'alle' && getSubcategories(activeCategory).length > 0 && (
              <>
                <Text style={styles.modalLabel}>Art</Text>
                <View style={styles.wrapRow}>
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
                </View>
              </>
            )}

            <Text style={styles.modalLabel}>Farbe</Text>
            <View style={[styles.wrapRow, styles.colorWrapRow]}>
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
            </View>

            <Text style={styles.modalLabel}>Stil</Text>
            <View style={styles.wrapRow}>
              {STYLES.map((style) => (
                <CategoryChip
                  key={style.id}
                  label={style.label}
                  icon={style.icon}
                  selected={activeStyle === style.id}
                  onPress={() =>
                    setActiveStyle((current) => (current === style.id ? null : style.id))
                  }
                />
              ))}
            </View>

            {activeFilterCount > 0 && (
              <Pressable style={styles.modalResetButton} onPress={resetFilters}>
                <Text style={styles.modalResetButtonText}>Filter zurücksetzen</Text>
              </Pressable>
            )}
          </ScrollView>
        </View>
      </Modal>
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
  mutedText: {
    color: theme.colors.textMuted,
  },
  emptyText: {
    color: theme.colors.textMuted,
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  hint: {
    fontSize: 11,
    color: theme.colors.textMuted,
    flexShrink: 1,
    marginRight: theme.spacing.sm,
  },
  selectCountText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  selectButton: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.pill,
  },
  selectButtonText: {
    color: theme.colors.text,
    fontWeight: '600',
    fontSize: 13,
  },
  cancelButton: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
  },
  cancelButtonText: {
    color: theme.colors.primary,
    fontWeight: '600',
    fontSize: 13,
  },
  addButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.pill,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  searchWrap: {
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    height: 48,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: theme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 15,
    color: theme.colors.text,
  },
  searchClearButton: {
    width: 22,
    height: 22,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: theme.spacing.sm,
  },
  searchClearButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  toolRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  toolButton: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  toolButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.text,
  },
  activeFilterScroll: {
    maxHeight: 40,
    marginBottom: theme.spacing.sm,
  },
  activeFilterContent: {
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  activeFilterChip: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    justifyContent: 'center',
  },
  activeFilterChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  resetFilterChip: {
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.sm,
  },
  resetFilterChipText: {
    color: theme.colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  list: {
    padding: theme.spacing.md,
  },
  listWithActionBar: {
    paddingBottom: 100,
  },
  row: {
    justifyContent: 'space-between',
  },
  cardWrap: {
    width: '47%',
    marginBottom: theme.spacing.md,
  },
  actionBar: {
    position: 'absolute',
    left: theme.spacing.md,
    right: theme.spacing.md,
    bottom: theme.spacing.lg,
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.sm,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  actionBarButton: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  actionBarButtonIcon: {
    fontSize: 18,
  },
  actionBarButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.text,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.text,
  },
  modalDoneText: {
    color: theme.colors.primary,
    fontWeight: '700',
    fontSize: 15,
  },
  modalContent: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  modalLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  colorWrapRow: {
    gap: theme.spacing.sm,
  },
  modalResetButton: {
    marginTop: theme.spacing.lg,
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
  },
  modalResetButtonText: {
    color: theme.colors.danger,
    fontWeight: '600',
    fontSize: 14,
  },
});
