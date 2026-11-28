import { useCallback } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { ClothingCard, getItemDisplayName } from '../../src/components/ClothingCard';
import { SwipeableRow } from '../../src/components/SwipeableRow';
import { hapticSuccess } from '../../src/utils/haptics';
import { theme } from '../../src/theme';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { LoadingView } from '../../src/ui/LoadingView';
import { ui } from '../../src/ui/styles';
import { useToast } from '../../src/ui/Toast';
import type { ClothingItem } from '../../src/types';

function openPicker() {
  router.push({ pathname: '/pick-items', params: { target: 'laundry' } });
}

export default function LaundryScreen() {
  const { laundryItems, markItemsWashed, isLoading } = useCloset();
  const showToast = useToast();

  const handleWashed = useCallback(
    (item: ClothingItem) => {
      markItemsWashed([item.id]);
      showToast(`„${getItemDisplayName(item)}“ ist wieder sauber im Schrank`);
    },
    [markItemsWashed, showToast]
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
            showToast('Wäschekorb geleert ✨');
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
              icon: '✅',
              color: theme.colors.success,
              onPress: () => handleWashed(item),
            },
          ]}
        >
          <ClothingCard
            item={item}
            showStatusBadges={false}
            onPress={() => router.push({ pathname: '/item/[id]', params: { id: item.id } })}
          />
        </SwipeableRow>
      </View>
    ),
    [handleWashed]
  );

  if (isLoading) {
    return <LoadingView />;
  }

  return (
    <View style={ui.screen}>
      <View style={styles.topBar}>
        <Button label="Kleidung hinzufügen" icon="+" size="sm" onPress={openPicker} />
        <Button
          label="Pflegesymbole"
          icon="❓"
          variant="secondary"
          size="sm"
          onPress={() => router.push('/laundry-symbols')}
        />
      </View>

      {laundryItems.length === 0 ? (
        <EmptyState
          icon="🎉"
          title="Nichts in der Wäsche"
          description="Lege getragene Teile hier ab – per Linkswisch im Kleiderschrank oder über „Kleidung hinzufügen“."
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
              <View style={styles.summaryText}>
                <Text style={styles.summaryTitle}>
                  {laundryItems.length} Teil{laundryItems.length === 1 ? '' : 'e'} im Wäschekorb
                </Text>
                <Text style={ui.hint}>Nach links wischen, wenn ein Teil sauber ist.</Text>
              </View>
              <Button label="Alles gewaschen" variant="success" size="sm" onPress={handleAllWashed} />
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.successSoft,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  summaryText: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: theme.font.body,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 2,
  },
});
