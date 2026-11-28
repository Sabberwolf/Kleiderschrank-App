import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { ClothingCard } from '../../src/components/ClothingCard';
import { SwipeableRow } from '../../src/components/SwipeableRow';
import { theme } from '../../src/theme';

export default function LaundryScreen() {
  const { laundryItems, toggleLaundry, isLoading } = useCloset();

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <Text style={styles.mutedText}>Lade…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.hint}>Nach links wischen: Sauber</Text>
        <View style={styles.topBarActions}>
          <Pressable
            style={styles.helpButton}
            onPress={() => router.push('/laundry-symbols')}
          >
            <Text style={styles.helpButtonText}>❓</Text>
          </Pressable>
          <Pressable
            style={styles.addButton}
            onPress={() =>
              router.push({ pathname: '/pick-items', params: { target: 'laundry' } })
            }
          >
            <Text style={styles.addButtonText}>+ Kleidung hinzufügen</Text>
          </Pressable>
        </View>
      </View>

      {laundryItems.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyText}>Nichts in der Wäsche 🎉</Text>
        </View>
      ) : (
        <FlatList
          data={laundryItems}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.cardWrap}>
              <SwipeableRow
                actions={[
                  {
                    key: 'clean',
                    label: 'Sauber',
                    icon: '✅',
                    color: theme.colors.success,
                    onPress: () => toggleLaundry(item.id),
                  },
                ]}
              >
                <ClothingCard
                  item={item}
                  showStatusBadges={false}
                  onPress={() =>
                    router.push({ pathname: '/item/[id]', params: { id: item.id } })
                  }
                />
              </SwipeableRow>
            </View>
          )}
        />
      )}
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
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  helpButton: {
    width: 32,
    height: 32,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpButtonText: {
    fontSize: 14,
  },
  addButton: {
    backgroundColor: theme.colors.danger,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.pill,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  list: {
    padding: theme.spacing.md,
  },
  row: {
    justifyContent: 'space-between',
  },
  cardWrap: {
    width: '47%',
    marginBottom: theme.spacing.md,
  },
});
