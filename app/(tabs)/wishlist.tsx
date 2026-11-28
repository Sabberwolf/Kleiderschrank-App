import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { WishlistCard } from '../../src/components/WishlistCard';
import { SwipeableRow } from '../../src/components/SwipeableRow';
import { hapticSuccess } from '../../src/utils/haptics';
import { theme } from '../../src/theme';
import type { WishlistItem } from '../../src/types';

export default function WishlistScreen() {
  const { wishlist, buyWishlistItem, deleteWishlistItem, isLoading } = useCloset();

  const totalPrice = wishlist.reduce((sum, it) => sum + (it.price ?? 0), 0);

  function handleBuy(item: WishlistItem) {
    Alert.alert(
      'Als gekauft markieren',
      `"${item.name}" wird von der Wunschliste in deinen Kleiderschrank verschoben.`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Gekauft',
          onPress: () => {
            hapticSuccess();
            buyWishlistItem(item.id);
          },
        },
      ]
    );
  }

  function handleDelete(item: WishlistItem) {
    Alert.alert('Von Wunschliste entfernen', `"${item.name}" wirklich entfernen?`, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Entfernen', style: 'destructive', onPress: () => deleteWishlistItem(item.id) },
    ]);
  }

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
        <Text style={styles.hint}>
          {wishlist.length === 0
            ? 'Nach links wischen: Gekauft / Löschen'
            : `${wishlist.length} Teil${wishlist.length === 1 ? '' : 'e'}${
                totalPrice > 0 ? ` · ${totalPrice.toFixed(2).replace('.', ',')} €` : ''
              }`}
        </Text>
        <Pressable style={styles.addButton} onPress={() => router.push('/add-wishlist-item')}>
          <Text style={styles.addButtonText}>+ Hinzufügen</Text>
        </Pressable>
      </View>

      {wishlist.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyText}>
            Noch nichts auf der Wunschliste. Tippe auf "+ Hinzufügen", um ein Foto eines
            Kleidungsstücks zu speichern, das du dir wünschst.
          </Text>
        </View>
      ) : (
        <FlatList
          data={wishlist}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.cardWrap}>
              <SwipeableRow
                actions={[
                  {
                    key: 'buy',
                    label: 'Gekauft',
                    icon: '🛒',
                    color: theme.colors.success,
                    onPress: () => handleBuy(item),
                  },
                  {
                    key: 'delete',
                    label: 'Löschen',
                    icon: '🗑️',
                    color: theme.colors.danger,
                    onPress: () => handleDelete(item),
                  },
                ]}
              >
                <WishlistCard
                  item={item}
                  onPress={() =>
                    router.push({ pathname: '/wishlist-item/[id]', params: { id: item.id } })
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
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textMuted,
    flexShrink: 1,
    marginRight: theme.spacing.sm,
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
