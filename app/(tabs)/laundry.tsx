import { useCallback } from 'react';
import { Alert, FlatList, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { ClothingCard, getItemDisplayName } from '../../src/components/ClothingCard';
import { SwipeableRow } from '../../src/components/SwipeableRow';
import { hapticSelect, hapticSuccess } from '../../src/utils/haptics';
import { makeStyles, useTheme } from '../../src/theme';
import { showActionSheet } from '../../src/ui/ActionSheet';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { LoadingView } from '../../src/ui/LoadingView';
import { useUi } from '../../src/ui/styles';
import { useToast } from '../../src/ui/Toast';
import type { ClothingItem } from '../../src/types';

function openPicker() {
  router.push({ pathname: '/pick-items', params: { target: 'laundry' } });
}

function openItem(id: string) {
  router.push({ pathname: '/item/[id]', params: { id } });
}

export default function LaundryScreen() {
  const { laundryItems, markItemsWashed, isLoading } = useCloset();
  const showToast = useToast();
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();

  const handleWashed = useCallback(
    (item: ClothingItem) => {
      markItemsWashed([item.id]);
      showToast(`„${getItemDisplayName(item)}“ ist wieder sauber im Schrank`);
    },
    [markItemsWashed, showToast]
  );

  const handleMore = useCallback(
    (item: ClothingItem) => {
      hapticSelect();
      showActionSheet({
        title: getItemDisplayName(item),
        options: [
          { label: 'Ist gewaschen', icon: 'checkCircle', onPress: () => handleWashed(item) },
          { label: 'Details öffnen', icon: 'info', onPress: () => openItem(item.id) },
        ],
      });
    },
    [handleWashed]
  );

  function handleAllWashed() {
    const count = laundryItems.length;
    Alert.alert(
      'Alles gewaschen?',
      `${count} Kleidungsstück${count === 1 ? '' : 'e'} werden als sauber zurück in den Schrank gelegt.`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Alles gewaschen',
          onPress: () => {
            hapticSuccess();
            markItemsWashed(laundryItems.map((it) => it.id));
            showToast('Wäschekorb geleert');
          },
        },
      ]
    );
  }

  const renderItem = useCallback(
    ({ item }: { item: ClothingItem }) => (
      <View style={ui.gridCell}>
        <SwipeableRow
          actions={[
            {
              key: 'clean',
              label: 'Sauber',
              icon: 'checkCircle',
              color: theme.colors.success,
              onPress: () => handleWashed(item),
            },
          ]}
        >
          <ClothingCard
            item={item}
            showStatusBadges={false}
            onPress={() => openItem(item.id)}
            onMore={() => handleMore(item)}
          />
        </SwipeableRow>
      </View>
    ),
    [ui, theme, handleWashed, handleMore]
  );

  if (isLoading) {
    return <LoadingView />;
  }

  return (
    <View style={ui.screen}>
      <View style={styles.topBar}>
        <Button label="Kleidung hinzufügen" icon="add" size="sm" onPress={openPicker} />
        <Button
          label="Pflegesymbole"
          icon="help"
          variant="secondary"
          size="sm"
          onPress={() => router.push('/laundry-symbols')}
        />
      </View>

      {laundryItems.length === 0 ? (
        <EmptyState
          icon="sparklesOutline"
          title="Nichts in der Wäsche"
          description="Getragene Teile legst du über das Menü (⋯) einer Karte im Kleiderschrank hier ab – oder über „Kleidung hinzufügen“."
        />
      ) : (
        <FlatList
          data={laundryItems}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={ui.gridRow}
          contentContainerStyle={ui.gridList}
          renderItem={renderItem}
          ListHeaderComponent={
            <View style={styles.summary}>
              <Text style={styles.summaryTitle}>
                {laundryItems.length} Teil{laundryItems.length === 1 ? '' : 'e'} im Wäschekorb
              </Text>
              <Button
                label="Alles gewaschen"
                icon="checkDone"
                variant="success"
                size="sm"
                onPress={handleAllWashed}
              />
            </View>
          }
        />
      )}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  topBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.successSoft,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  summaryTitle: {
    flex: 1,
    minWidth: 140,
    fontSize: theme.font.body,
    fontWeight: '700',
    color: theme.colors.text,
  },
}));
