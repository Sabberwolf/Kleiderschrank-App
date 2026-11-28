import { memo, useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCloset } from '../../src/context/ClosetContext';
import { CATEGORIES, getCategoryById } from '../../src/data/categories';
import { COLOR_PALETTE, getColorById } from '../../src/data/colors';
import { getSubcategories, getSubcategoryLabel } from '../../src/data/subcategories';
import { STYLES, getStyleById } from '../../src/data/styles';
import { ClothingCard, getItemDisplayName } from '../../src/components/ClothingCard';
import { CategoryChip } from '../../src/components/CategoryChip';
import { ColorSwatch } from '../../src/components/ColorSwatch';
import { SwipeableRow } from '../../src/components/SwipeableRow';
import { getWashUrgencyForWears, type WashUrgency } from '../../src/utils/washUrgency';
import { getWearInfo } from '../../src/utils/wearStats';
import { hapticAction, hapticSelect, hapticSuccess } from '../../src/utils/haptics';
import { shadows, theme } from '../../src/theme';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { Fab } from '../../src/ui/Fab';
import { LoadingView } from '../../src/ui/LoadingView';
import { ui } from '../../src/ui/styles';
import { useToast } from '../../src/ui/Toast';
import type { ClothingCategory, ClothingItem, ClothingStyle } from '../../src/types';

type SortOption = 'newest' | 'mostWorn' | 'leastRecentlyWorn';

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Neueste zuerst',
  mostWorn: 'Meistgetragen',
  leastRecentlyWorn: 'Lange nicht getragen',
};

interface GridItemProps {
  item: ClothingItem;
  urgency: WashUrgency | null;
  selectMode: boolean;
  selected: boolean;
  onOpen: (id: string) => void;
  onToggleSelect: (id: string) => void;
  onStartSelect: (id: string) => void;
  onLaundry: (item: ClothingItem) => void;
  onTogglePacked: (item: ClothingItem) => void;
}

/** Eigene, memoisierte Zelle: Beim Tippen/Suchen werden nur geänderte Karten neu gezeichnet. */
const ClosetGridItem = memo(function ClosetGridItem({
  item,
  urgency,
  selectMode,
  selected,
  onOpen,
  onToggleSelect,
  onStartSelect,
  onLaundry,
  onTogglePacked,
}: GridItemProps) {
  if (selectMode) {
    return (
      <View style={ui.gridCell}>
        <ClothingCard
          item={item}
          selectable
          selected={selected}
          washUrgency={urgency}
          onPress={() => onToggleSelect(item.id)}
        />
      </View>
    );
  }
  return (
    <View style={ui.gridCell}>
      <SwipeableRow
        actions={[
          {
            key: 'laundry',
            label: 'Wäsche',
            icon: '🧺',
            color: theme.colors.danger,
            onPress: () => onLaundry(item),
          },
          {
            key: 'vacation',
            label: item.packedForTrip ? 'Auspacken' : 'Urlaub',
            icon: '🧳',
            color: theme.colors.travel,
            onPress: () => onTogglePacked(item),
          },
        ]}
      >
        <ClothingCard
          item={item}
          washUrgency={urgency}
          onPress={() => onOpen(item.id)}
          onLongPress={() => onStartSelect(item.id)}
        />
      </SwipeableRow>
    </View>
  );
});

export default function ClosetScreen() {
  const {
    items,
    visibleItems,
    wearIndex,
    togglePacked,
    addItemsToLaundry,
    addItemsToVacation,
    updateItem,
    deleteItems,
    isLoading,
  } = useCloset();
  const showToast = useToast();
  const insets = useSafeAreaInsets();
  const [activeCategory, setActiveCategory] = useState<ClothingCategory | 'alle'>('alle');
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);
  const [activeColorId, setActiveColorId] = useState<string | null>(null);
  const [activeStyle, setActiveStyle] = useState<ClothingStyle | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const activeFilterCount =
    (activeCategory !== 'alle' ? 1 : 0) +
    (activeSubcategory ? 1 : 0) +
    (activeColorId ? 1 : 0) +
    (activeStyle ? 1 : 0);

  function chooseSortOption() {
    Alert.alert('Sortieren nach', undefined, [
      ...(Object.keys(SORT_LABELS) as SortOption[]).map((option) => ({
        text: `${sortOption === option ? '✓ ' : ''}${SORT_LABELS[option]}`,
        onPress: () => setSortOption(option),
      })),
      { text: 'Abbrechen', style: 'cancel' as const },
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

  const exitSelectMode = useCallback(() => {
    setSelectMode(false);
    setSelectedIds(new Set());
  }, []);

  const toggleSelected = useCallback((id: string) => {
    hapticSelect();
    setSelectedIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  const startSelectMode = useCallback((id: string) => {
    hapticAction();
    setSelectMode(true);
    setSelectedIds(new Set([id]));
  }, []);

  const openItem = useCallback((id: string) => {
    router.push({ pathname: '/item/[id]', params: { id } });
  }, []);

  const handleLaundry = useCallback(
    (item: ClothingItem) => {
      addItemsToLaundry([item.id]);
      showToast(`„${getItemDisplayName(item)}“ liegt jetzt in der Wäsche`, {
        actionLabel: 'Rückgängig',
        // Bewusst kein "gewaschen" eintragen - das Teil war ja nur versehentlich im Korb.
        onAction: () => updateItem(item.id, { inLaundry: false }),
      });
    },
    [addItemsToLaundry, updateItem, showToast]
  );

  const handleTogglePacked = useCallback(
    (item: ClothingItem) => {
      togglePacked(item.id);
      showToast(
        item.packedForTrip
          ? `„${getItemDisplayName(item)}“ ausgepackt`
          : `„${getItemDisplayName(item)}“ ist im Koffer`
      );
    },
    [togglePacked, showToast]
  );

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return visibleItems.filter((item) => {
      if (activeCategory !== 'alle' && item.category !== activeCategory) return false;
      if (activeSubcategory && item.subcategory !== activeSubcategory) return false;
      if (activeColorId && !item.colorIds.includes(activeColorId)) return false;
      if (activeStyle && !item.styles.includes(activeStyle)) return false;
      if (query) {
        const haystack = [
          item.name,
          getCategoryById(item.category).label,
          getSubcategoryLabel(item.category, item.subcategory),
          item.size,
          ...item.colorIds.map((id) => getColorById(id)?.label),
          ...item.styles.map((id) => getStyleById(id)?.label),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [visibleItems, activeCategory, activeSubcategory, activeColorId, activeStyle, searchQuery]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    if (sortOption === 'mostWorn') {
      copy.sort(
        (a, b) =>
          getWearInfo(wearIndex, b.id).count - getWearInfo(wearIndex, a.id).count ||
          b.createdAt - a.createdAt
      );
    } else if (sortOption === 'leastRecentlyWorn') {
      copy.sort(
        (a, b) =>
          (getWearInfo(wearIndex, a.id).lastWornAt ?? 0) -
            (getWearInfo(wearIndex, b.id).lastWornAt ?? 0) || a.createdAt - b.createdAt
      );
    } else {
      copy.sort((a, b) => b.createdAt - a.createdAt);
    }
    return copy;
  }, [filtered, sortOption, wearIndex]);

  // Auswahl auf das beschränken, was aktuell sichtbar ist - sonst würden Sammelaktionen
  // auch Teile treffen, die durch einen Filter gerade ausgeblendet sind.
  const selectedVisibleIds = useMemo(
    () => sorted.filter((item) => selectedIds.has(item.id)).map((item) => item.id),
    [sorted, selectedIds]
  );
  const selectedCount = selectedVisibleIds.length;
  const allSelected = sorted.length > 0 && selectedCount === sorted.length;

  function toggleSelectAll() {
    hapticSelect();
    setSelectedIds(allSelected ? new Set() : new Set(sorted.map((item) => item.id)));
  }

  function handleBulkLaundry() {
    hapticSuccess();
    addItemsToLaundry(selectedVisibleIds);
    showToast(`${selectedCount} Teil${selectedCount === 1 ? '' : 'e'} in die Wäsche gelegt`);
    exitSelectMode();
  }

  function handleBulkVacation() {
    hapticSuccess();
    addItemsToVacation(selectedVisibleIds);
    showToast(`${selectedCount} Teil${selectedCount === 1 ? '' : 'e'} eingepackt`);
    exitSelectMode();
  }

  function handleBulkDelete() {
    Alert.alert(
      'Kleidungsstücke löschen',
      `Möchtest du ${selectedCount} Kleidungsstück${selectedCount === 1 ? '' : 'e'} wirklich dauerhaft löschen? Die Teile werden auch aus Outfits und der Statistik entfernt.`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Löschen',
          style: 'destructive',
          onPress: () => {
            hapticSuccess();
            deleteItems(selectedVisibleIds);
            exitSelectMode();
          },
        },
      ]
    );
  }

  const renderItem = useCallback(
    ({ item }: { item: ClothingItem }) => (
      <ClosetGridItem
        item={item}
        urgency={getWashUrgencyForWears(
          item.category,
          getWearInfo(wearIndex, item.id).wearsSinceWash
        )}
        selectMode={selectMode}
        selected={selectedIds.has(item.id)}
        onOpen={openItem}
        onToggleSelect={toggleSelected}
        onStartSelect={startSelectMode}
        onLaundry={handleLaundry}
        onTogglePacked={handleTogglePacked}
      />
    ),
    [
      wearIndex,
      selectMode,
      selectedIds,
      openItem,
      toggleSelected,
      startSelectMode,
      handleLaundry,
      handleTogglePacked,
    ]
  );

  if (isLoading) {
    return <LoadingView label="Kleiderschrank wird geladen…" />;
  }

  const hasNoItems = items.length === 0;
  const isSearchingOrFiltering = activeFilterCount > 0 || searchQuery.trim().length > 0;

  return (
    <View style={ui.screen}>
      {!hasNoItems && (
        <>
          <View style={styles.searchRow}>
            <View style={styles.searchBar}>
              <Text style={styles.searchIcon}>🔍</Text>
              <TextInput
                style={styles.searchInput}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Name, Kategorie, Farbe …"
                placeholderTextColor={theme.colors.textMuted}
                accessibilityLabel="Kleiderschrank durchsuchen"
                returnKeyType="search"
                autoCorrect={false}
                maxLength={60}
              />
              {searchQuery.length > 0 && (
                <Pressable
                  style={styles.searchClearButton}
                  onPress={() => setSearchQuery('')}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel="Suche leeren"
                >
                  <Text style={styles.searchClearButtonText}>✕</Text>
                </Pressable>
              )}
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.filterButton,
                activeFilterCount > 0 && styles.filterButtonActive,
                pressed && styles.pressed,
              ]}
              onPress={() => setFilterModalVisible(true)}
              accessibilityRole="button"
              accessibilityLabel={
                activeFilterCount > 0 ? `Filter, ${activeFilterCount} aktiv` : 'Filter'
              }
            >
              <Text style={styles.filterButtonIcon}>🎚️</Text>
              {activeFilterCount > 0 && (
                <View style={styles.filterBadge}>
                  <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                </View>
              )}
            </Pressable>
          </View>

          {selectMode ? (
            <View style={styles.toolRow}>
              <Text style={styles.selectCountText}>{selectedCount} ausgewählt</Text>
              <View style={styles.toolRowActions}>
                <Button
                  label={allSelected ? 'Keine' : 'Alle'}
                  variant="secondary"
                  size="sm"
                  onPress={toggleSelectAll}
                />
                <Button label="Fertig" size="sm" onPress={exitSelectMode} />
              </View>
            </View>
          ) : (
            <View style={styles.toolRow}>
              <Text style={ui.hint}>
                {sorted.length} Teil{sorted.length === 1 ? '' : 'e'}
              </Text>
              <View style={styles.toolRowActions}>
                <Button
                  label={SORT_LABELS[sortOption]}
                  icon="⇅"
                  variant="secondary"
                  size="sm"
                  onPress={chooseSortOption}
                  accessibilityLabel={`Sortierung: ${SORT_LABELS[sortOption]}`}
                />
                <Button
                  label="Auswählen"
                  variant="secondary"
                  size="sm"
                  onPress={() => setSelectMode(true)}
                />
              </View>
            </View>
          )}

          {activeFilterCount > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.activeFilterScroll}
              contentContainerStyle={styles.activeFilterContent}
            >
              {activeCategory !== 'alle' && (
                <ActiveFilterChip
                  label={getCategoryById(activeCategory).label}
                  onRemove={() => selectCategory('alle')}
                />
              )}
              {activeCategory !== 'alle' && activeSubcategory && (
                <ActiveFilterChip
                  label={getSubcategoryLabel(activeCategory, activeSubcategory) ?? activeSubcategory}
                  onRemove={() => setActiveSubcategory(null)}
                />
              )}
              {activeColorId && (
                <ActiveFilterChip
                  label={getColorById(activeColorId)?.label ?? activeColorId}
                  onRemove={() => setActiveColorId(null)}
                />
              )}
              {activeStyle && (
                <ActiveFilterChip
                  label={getStyleById(activeStyle)?.label ?? activeStyle}
                  onRemove={() => setActiveStyle(null)}
                />
              )}
              {activeFilterCount > 1 && (
                <Pressable
                  style={styles.resetFilterChip}
                  onPress={resetFilters}
                  hitSlop={8}
                  accessibilityRole="button"
                >
                  <Text style={styles.resetFilterChipText}>Alle zurücksetzen</Text>
                </Pressable>
              )}
            </ScrollView>
          )}
        </>
      )}

      {hasNoItems ? (
        <EmptyState
          icon="👚"
          title="Dein Kleiderschrank ist noch leer"
          description="Fotografiere dein erstes Kleidungsstück – danach kannst du Outfits zusammenstellen, die Wäsche im Blick behalten und für Reisen packen."
          actionLabel="Kleidungsstück hinzufügen"
          onAction={() => router.push('/add-item')}
        />
      ) : sorted.length === 0 ? (
        isSearchingOrFiltering ? (
          <EmptyState
            icon="🔍"
            title="Nichts gefunden"
            description="Für diese Suche bzw. diese Filter gibt es keine Kleidungsstücke."
            actionLabel="Suche & Filter zurücksetzen"
            onAction={() => {
              resetFilters();
              setSearchQuery('');
            }}
          />
        ) : (
          <EmptyState
            icon="🧺"
            title="Alles in der Wäsche"
            description="Alle deine Kleidungsstücke liegen gerade im Wäschekorb."
            actionLabel="Zur Wäsche"
            onAction={() => router.push('/laundry')}
          />
        )
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={ui.gridRow}
          contentContainerStyle={ui.gridList}
          renderItem={renderItem}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          initialNumToRender={8}
          windowSize={7}
          ListFooterComponent={
            selectMode ? null : (
              <Text style={styles.swipeHint}>
                Tipp: Karte nach links wischen für Wäsche & Urlaub, lange drücken zum Auswählen.
              </Text>
            )
          }
        />
      )}

      {!hasNoItems && !selectMode && (
        <Fab label="Hinzufügen" onPress={() => router.push('/add-item')} />
      )}

      {selectMode && selectedCount > 0 && (
        <View style={styles.actionBar}>
          <BulkAction icon="🧺" label="Wäsche" onPress={handleBulkLaundry} />
          <BulkAction icon="🧳" label="Urlaub" onPress={handleBulkVacation} />
          <BulkAction icon="🗑️" label="Löschen" danger onPress={handleBulkDelete} />
        </View>
      )}

      <Modal
        visible={filterModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={[ui.screen, Platform.OS === 'android' && { paddingTop: insets.top }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filter</Text>
            {activeFilterCount > 0 && (
              <Pressable onPress={resetFilters} hitSlop={12} accessibilityRole="button">
                <Text style={styles.modalResetText}>Zurücksetzen</Text>
              </Pressable>
            )}
          </View>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Text style={[ui.label, styles.firstLabel]}>Kategorie</Text>
            <View style={ui.chipRow}>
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
                <Text style={ui.label}>Art</Text>
                <View style={ui.chipRow}>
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

            <Text style={ui.label}>Farbe</Text>
            <View style={ui.colorRow}>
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

            <Text style={ui.label}>Stil</Text>
            <View style={ui.chipRow}>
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
          </ScrollView>
          <View style={[styles.modalFooter, { paddingBottom: insets.bottom + theme.spacing.md }]}>
            <Button
              label={`${sorted.length} Teil${sorted.length === 1 ? '' : 'e'} anzeigen`}
              onPress={() => setFilterModalVisible(false)}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ActiveFilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.activeFilterChip, pressed && styles.pressed]}
      onPress={onRemove}
      hitSlop={{ top: 8, bottom: 8 }}
      accessibilityRole="button"
      accessibilityLabel={`Filter ${label} entfernen`}
    >
      <Text style={styles.activeFilterChipText}>{label} ✕</Text>
    </Pressable>
  );
}

function BulkAction({
  icon,
  label,
  danger = false,
  onPress,
}: {
  icon: string;
  label: string;
  danger?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.actionBarButton, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={styles.actionBarButtonIcon}>{icon}</Text>
      <Text style={[styles.actionBarButtonText, danger && { color: theme.colors.danger }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.7,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    height: 48,
  },
  searchIcon: {
    fontSize: 15,
    marginRight: theme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: theme.font.body,
    color: theme.colors.text,
  },
  searchClearButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: theme.spacing.sm,
  },
  searchClearButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.text,
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButtonActive: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.primary,
  },
  filterButtonIcon: {
    fontSize: 18,
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: {
    color: theme.colors.onPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  toolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm + 2,
  },
  toolRowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    flexShrink: 1,
  },
  selectCountText: {
    fontSize: theme.font.body,
    fontWeight: '700',
    color: theme.colors.text,
  },
  activeFilterScroll: {
    flexGrow: 0,
    marginTop: theme.spacing.sm + 2,
  },
  activeFilterContent: {
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.sm,
    alignItems: 'center',
  },
  activeFilterChip: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
  },
  activeFilterChipText: {
    color: theme.colors.onPrimary,
    fontSize: theme.font.caption,
    fontWeight: '700',
  },
  resetFilterChip: {
    paddingHorizontal: theme.spacing.sm,
  },
  resetFilterChipText: {
    color: theme.colors.danger,
    fontSize: theme.font.caption,
    fontWeight: '700',
  },
  swipeHint: {
    fontSize: theme.font.caption,
    color: theme.colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
  },
  actionBar: {
    position: 'absolute',
    left: theme.spacing.md,
    right: theme.spacing.md,
    bottom: theme.spacing.md,
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...shadows.raised,
  },
  actionBarButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 60,
  },
  actionBarButtonIcon: {
    fontSize: 20,
  },
  actionBarButtonText: {
    fontSize: theme.font.caption,
    fontWeight: '700',
    color: theme.colors.text,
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
    fontSize: theme.font.heading,
    fontWeight: '800',
    color: theme.colors.text,
  },
  modalResetText: {
    color: theme.colors.danger,
    fontWeight: '700',
    fontSize: 14,
  },
  modalContent: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  firstLabel: {
    marginTop: 0,
  },
  modalFooter: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.background,
  },
});
