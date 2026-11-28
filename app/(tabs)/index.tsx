import { memo, useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCloset } from '../../src/context/ClosetContext';
import { CATEGORIES, getCategoryById } from '../../src/data/categories';
import { COLOR_PALETTE, getColorById } from '../../src/data/colors';
import { getSubcategoriesInUse, getSubcategoryLabel } from '../../src/data/subcategories';
import { STYLES, getStyleById } from '../../src/data/styles';
import { ClothingCard, getItemDisplayName } from '../../src/components/ClothingCard';
import { CategoryChip } from '../../src/components/CategoryChip';
import { ColorSwatch } from '../../src/components/ColorSwatch';
import { SwipeableRow } from '../../src/components/SwipeableRow';
import { useAddToTrip } from '../../src/hooks/useAddToTrip';
import { getWashUrgencyForWears, type WashUrgency } from '../../src/utils/washUrgency';
import { findWearEntryForDay, getWearInfo } from '../../src/utils/wearStats';
import { toISODate } from '../../src/utils/tripUtils';
import { hapticAction, hapticSelect, hapticSuccess } from '../../src/utils/haptics';
import { pickMultipleFromLibrary } from '../../src/utils/imagePicker';
import { setPendingPhotos } from '../../src/utils/pendingPhotos';
import { makeStyles, shadows, useTheme } from '../../src/theme';
import { showActionSheet } from '../../src/ui/ActionSheet';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { Fab } from '../../src/ui/Fab';
import { Icon, type IconName } from '../../src/ui/Icon';
import { LoadingView } from '../../src/ui/LoadingView';
import { useUi } from '../../src/ui/styles';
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
  packed: boolean;
  selectMode: boolean;
  selected: boolean;
  onOpen: (id: string) => void;
  onToggleSelect: (id: string) => void;
  onStartSelect: (id: string) => void;
  onLaundry: (item: ClothingItem) => void;
  onWashed: (item: ClothingItem) => void;
  onPack: (item: ClothingItem) => void;
  onMore: (item: ClothingItem) => void;
}

/** Eigene, memoisierte Zelle: Beim Tippen/Suchen werden nur geänderte Karten neu gezeichnet. */
const ClosetGridItem = memo(function ClosetGridItem({
  item,
  urgency,
  packed,
  selectMode,
  selected,
  onOpen,
  onToggleSelect,
  onStartSelect,
  onLaundry,
  onWashed,
  onPack,
  onMore,
}: GridItemProps) {
  const theme = useTheme();
  const ui = useUi();
  if (selectMode) {
    return (
      <View style={ui.gridCell}>
        <ClothingCard
          item={item}
          selectable
          selected={selected}
          packed={packed}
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
          // Sichtbare Wäsche-Teile (Filter "Wäsche mit anzeigen") liegen schon im Korb –
          // "Wäsche" wäre dort ein Klick ins Leere. Derselbe Wisch bietet dann den
          // Rückweg an, mit Beschriftung und Farbe wie im Wäsche-Tab.
          item.inLaundry
            ? {
                key: 'clean',
                label: 'Sauber',
                icon: 'checkCircle',
                color: theme.colors.success,
                onPress: () => onWashed(item),
              }
            : {
                key: 'laundry',
                label: 'Wäsche',
                icon: 'basket',
                color: theme.colors.danger,
                onPress: () => onLaundry(item),
              },
          {
            key: 'pack',
            label: 'Packliste',
            icon: 'airplane',
            color: theme.colors.travel,
            onPress: () => onPack(item),
          },
        ]}
      >
        <ClothingCard
          item={item}
          packed={packed}
          washUrgency={urgency}
          onPress={() => onOpen(item.id)}
          onLongPress={() => onStartSelect(item.id)}
          onMore={() => onMore(item)}
        />
      </SwipeableRow>
    </View>
  );
});

export default function ClosetScreen() {
  const {
    items,
    visibleItems,
    laundryItems,
    wearLog,
    wearIndex,
    packedItemIds,
    addItemsToLaundry,
    markItemsWashed,
    updateItem,
    deleteItems,
    toggleWornToday,
    isLoading,
  } = useCloset();
  const showToast = useToast();
  const addToTrip = useAddToTrip();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();
  const [activeCategory, setActiveCategory] = useState<ClothingCategory | 'alle'>('alle');
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);
  const [activeColorId, setActiveColorId] = useState<string | null>(null);
  const [activeStyle, setActiveStyle] = useState<ClothingStyle | null>(null);
  const [onlyIncomplete, setOnlyIncomplete] = useState(false);
  // Standardmäßig bleibt der Korb ausgeblendet: Der Kleiderschrank zeigt, was anziehbar ist.
  const [showLaundryItems, setShowLaundryItems] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('newest');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const activeFilterCount =
    (activeCategory !== 'alle' ? 1 : 0) +
    (activeSubcategory ? 1 : 0) +
    (activeColorId ? 1 : 0) +
    (activeStyle ? 1 : 0) +
    (onlyIncomplete ? 1 : 0) +
    (showLaundryItems ? 1 : 0);

  /** Grundmenge des Grids: ohne den Schalter bleiben Teile aus dem Wäschekorb außen vor. */
  const baseItems = showLaundryItems ? items : visibleItems;

  // Teile ohne Farbe stammen meist aus der Schnell-Erfassung und warten noch auf Details.
  const incompleteCount = useMemo(
    () => baseItems.filter((item) => item.colorIds.length === 0).length,
    [baseItems]
  );

  function chooseHowToAdd() {
    showActionSheet({
      title: 'Kleidung hinzufügen',
      options: [
        {
          label: 'Ein Teil mit Details',
          detail: 'Foto aufnehmen oder auswählen und alles direkt eintragen',
          icon: 'camera',
          onPress: () => router.push('/add-item'),
        },
        {
          label: 'Mehrere Fotos auf einmal',
          detail: 'Schnell-Erfassung – Details später ergänzen',
          icon: 'images',
          onPress: async () => {
            const picked = await pickMultipleFromLibrary();
            if (picked.length === 0) return;
            setPendingPhotos(picked);
            router.push('/quick-add');
          },
        },
      ],
    });
  }

  function chooseSortOption() {
    showActionSheet({
      title: 'Sortieren nach',
      options: (Object.keys(SORT_LABELS) as SortOption[]).map((option) => ({
        label: SORT_LABELS[option],
        selected: sortOption === option,
        onPress: () => setSortOption(option),
      })),
    });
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
    setOnlyIncomplete(false);
    setShowLaundryItems(false);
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

  // Gleiche Wirkung und Wortwahl wie im Wäsche-Tab: Das Teil gilt damit als gewaschen.
  const handleWashed = useCallback(
    (item: ClothingItem) => {
      markItemsWashed([item.id]);
      showToast(`„${getItemDisplayName(item)}“ ist wieder sauber im Schrank`);
    },
    [markItemsWashed, showToast]
  );

  const handlePack = useCallback((item: ClothingItem) => addToTrip([item.id]), [addToTrip]);

  const confirmDelete = useCallback(
    (ids: string[], onDeleted?: () => void) => {
      const count = ids.length;
      Alert.alert(
        count === 1 ? 'Kleidungsstück löschen' : 'Kleidungsstücke löschen',
        `Möchtest du ${
          count === 1 ? 'dieses Kleidungsstück' : `${count} Kleidungsstücke`
        } wirklich dauerhaft löschen? Die Teile werden auch aus Outfits, Packlisten und der Statistik entfernt.`,
        [
          { text: 'Abbrechen', style: 'cancel' },
          {
            text: 'Löschen',
            style: 'destructive',
            onPress: () => {
              hapticSuccess();
              deleteItems(ids);
              onDeleted?.();
            },
          },
        ]
      );
    },
    [deleteItems]
  );

  /** Alle Aktionen zu einem Teil – sichtbar über den Menü-Button der Karte. */
  const handleMore = useCallback(
    (item: ClothingItem) => {
      hapticSelect();
      // Der Eintrag ist ein Schalter für den heutigen Tag. Das Menü zeigt deshalb – wie der
      // Button in der Detailansicht – ob heute schon eingetragen ist, statt bei jedem Antippen
      // kommentarlos zwischen "eingetragen" und "entfernt" zu wechseln.
      const wornToday =
        findWearEntryForDay(wearLog, toISODate(new Date()), [item.id]) !== undefined;
      showActionSheet({
        title: getItemDisplayName(item),
        options: [
          {
            label: wornToday ? 'Heute getragen' : 'Heute getragen?',
            detail: wornToday ? 'Antippen, um den Eintrag zu entfernen' : undefined,
            icon: wornToday ? 'checkDone' : 'shirtOutline',
            selected: wornToday,
            onPress: () => {
              const nowWorn = toggleWornToday([item.id]);
              showToast(nowWorn ? 'Als heute getragen eingetragen' : 'Eintrag für heute entfernt');
            },
          },
          item.inLaundry
            ? { label: 'Ist gewaschen', icon: 'checkCircle', onPress: () => handleWashed(item) }
            : { label: 'In die Wäsche', icon: 'basketOutline', onPress: () => handleLaundry(item) },
          { label: 'Auf eine Packliste', icon: 'airplaneOutline', onPress: () => handlePack(item) },
          { label: 'Mehrere auswählen', icon: 'checkCircle', onPress: () => startSelectMode(item.id) },
          {
            label: 'Löschen',
            icon: 'trash',
            destructive: true,
            onPress: () => confirmDelete([item.id]),
          },
        ],
      });
    },
    [
      wearLog,
      toggleWornToday,
      showToast,
      handleLaundry,
      handleWashed,
      handlePack,
      startSelectMode,
      confirmDelete,
    ]
  );

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return baseItems.filter((item) => {
      if (activeCategory !== 'alle' && item.category !== activeCategory) return false;
      if (activeSubcategory && item.subcategory !== activeSubcategory) return false;
      if (activeColorId && !item.colorIds.includes(activeColorId)) return false;
      if (activeStyle && !item.styles.includes(activeStyle)) return false;
      if (onlyIncomplete && item.colorIds.length > 0) return false;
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
  }, [
    baseItems,
    activeCategory,
    activeSubcategory,
    activeColorId,
    activeStyle,
    onlyIncomplete,
    searchQuery,
  ]);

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
    // Mit "Wäsche mit anzeigen" können Teile ausgewählt sein, die schon im Korb liegen.
    // Gemeldet wird nur, was wirklich neu hineinkommt.
    const ids = sorted
      .filter((item) => selectedIds.has(item.id) && !item.inLaundry)
      .map((item) => item.id);
    if (ids.length === 0) {
      showToast('Die ausgewählten Teile liegen schon in der Wäsche');
    } else {
      hapticSuccess();
      addItemsToLaundry(ids);
      showToast(`${ids.length} Teil${ids.length === 1 ? '' : 'e'} in die Wäsche gelegt`);
    }
    exitSelectMode();
  }

  function handleBulkPack() {
    addToTrip(selectedVisibleIds);
    exitSelectMode();
  }

  const renderItem = useCallback(
    ({ item }: { item: ClothingItem }) => (
      <ClosetGridItem
        item={item}
        urgency={getWashUrgencyForWears(
          item.category,
          getWearInfo(wearIndex, item.id).wearsSinceWash,
          item.subcategory
        )}
        packed={packedItemIds.has(item.id)}
        selectMode={selectMode}
        selected={selectedIds.has(item.id)}
        onOpen={openItem}
        onToggleSelect={toggleSelected}
        onStartSelect={startSelectMode}
        onLaundry={handleLaundry}
        onWashed={handleWashed}
        onPack={handlePack}
        onMore={handleMore}
      />
    ),
    [
      wearIndex,
      packedItemIds,
      selectMode,
      selectedIds,
      openItem,
      toggleSelected,
      startSelectMode,
      handleLaundry,
      handleWashed,
      handlePack,
      handleMore,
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
              <Icon name="search" size={18} color={theme.colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Name, Kategorie, Farbe …"
                placeholderTextColor={theme.colors.textMuted}
                keyboardAppearance={theme.dark ? 'dark' : 'light'}
                accessibilityLabel="Kleiderschrank durchsuchen"
                returnKeyType="search"
                autoCorrect={false}
                maxLength={60}
              />
              {searchQuery.length > 0 && (
                <Pressable
                  onPress={() => setSearchQuery('')}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel="Suche leeren"
                >
                  <Icon name="closeCircle" size={20} color={theme.colors.textMuted} />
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
              <Icon
                name="filter"
                size={22}
                color={activeFilterCount > 0 ? theme.colors.primaryText : theme.colors.text}
              />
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
                  icon="sort"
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
              {onlyIncomplete && (
                <ActiveFilterChip label="Details fehlen" onRemove={() => setOnlyIncomplete(false)} />
              )}
              {showLaundryItems && (
                <ActiveFilterChip
                  label="Wäsche mit anzeigen"
                  onRemove={() => setShowLaundryItems(false)}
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
          icon="shirtOutline"
          title="Dein Kleiderschrank ist noch leer"
          description="Fotografiere dein erstes Kleidungsstück – danach kannst du Outfits zusammenstellen, die Wäsche im Blick behalten und für Reisen packen."
          actionLabel="Kleidungsstück hinzufügen"
          onAction={chooseHowToAdd}
        />
      ) : sorted.length === 0 ? (
        isSearchingOrFiltering ? (
          <EmptyState
            icon="search"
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
            icon="basketOutline"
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
        />
      )}

      {!hasNoItems && !selectMode && (
        <Fab
          label="Hinzufügen"
          accessibilityLabel="Kleidungsstück hinzufügen"
          onPress={chooseHowToAdd}
        />
      )}

      {selectMode && selectedCount > 0 && (
        <View style={styles.actionBar}>
          <BulkAction icon="basketOutline" label="Wäsche" onPress={handleBulkLaundry} />
          <BulkAction icon="airplaneOutline" label="Packliste" onPress={handleBulkPack} />
          <BulkAction
            icon="trash"
            label="Löschen"
            danger
            onPress={() => confirmDelete(selectedVisibleIds, exitSelectMode)}
          />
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

            {activeCategory !== 'alle' && (
              <>
                <Text style={ui.label}>Art</Text>
                <View style={ui.chipRow}>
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

            {(incompleteCount > 0 || onlyIncomplete) && (
              <>
                <Text style={ui.label}>Vollständigkeit</Text>
                <View style={ui.chipRow}>
                  <CategoryChip
                    label={`Details fehlen (${incompleteCount})`}
                    icon="pencil"
                    selected={onlyIncomplete}
                    onPress={() => setOnlyIncomplete((value) => !value)}
                  />
                </View>
              </>
            )}

            {(laundryItems.length > 0 || showLaundryItems) && (
              <>
                <Text style={ui.label}>Wäschekorb</Text>
                <View style={ui.chipRow}>
                  <CategoryChip
                    label={`Wäsche mit anzeigen (${laundryItems.length})`}
                    icon="basketOutline"
                    selected={showLaundryItems}
                    onPress={() => setShowLaundryItems((value) => !value)}
                  />
                </View>
              </>
            )}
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
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      style={({ pressed }) => [styles.activeFilterChip, pressed && styles.pressed]}
      onPress={onRemove}
      hitSlop={{ top: 8, bottom: 8 }}
      accessibilityRole="button"
      accessibilityLabel={`Filter ${label} entfernen`}
    >
      <Text style={styles.activeFilterChipText}>{label}</Text>
      <Icon name="close" size={14} color={theme.colors.onPrimary} />
    </Pressable>
  );
}

function BulkAction({
  icon,
  label,
  danger = false,
  onPress,
}: {
  icon: IconName;
  label: string;
  danger?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const styles = useStyles();
  const color = danger ? theme.colors.dangerText : theme.colors.text;
  return (
    <Pressable
      style={({ pressed }) => [styles.actionBarButton, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Icon name={icon} size={22} color={color} />
      <Text style={[styles.actionBarButtonText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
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
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    height: 48,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: theme.font.body,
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
    borderColor: theme.colors.primaryText,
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
    // Eine ScrollView darf von Haus aus schrumpfen. Neben der langen Liste darunter wurde
    // die Chip-Zeile sonst auf wenige Pixel zusammengedrückt und war kaum noch lesbar.
    flexShrink: 0,
    marginTop: theme.spacing.sm + 2,
  },
  activeFilterContent: {
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.sm,
    alignItems: 'center',
  },
  activeFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    paddingLeft: theme.spacing.md,
    paddingRight: theme.spacing.sm + 2,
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
    color: theme.colors.dangerText,
    fontSize: theme.font.caption,
    fontWeight: '700',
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
    gap: 3,
    minHeight: 60,
  },
  actionBarButtonText: {
    fontSize: theme.font.caption,
    fontWeight: '700',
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
    color: theme.colors.dangerText,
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
}));
