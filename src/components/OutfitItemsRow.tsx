import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { getCategoryById } from '../data/categories';
import { theme } from '../theme';
import type { ClothingItem } from '../types';
import { getItemDisplayName } from './ClothingCard';

function OutfitItemsRowBase({ items }: { items: ClothingItem[] }) {
  return (
    <View style={styles.row}>
      {items.map((item) => (
        <View
          key={item.id}
          style={styles.itemWrap}
          accessible
          accessibilityLabel={`${getItemDisplayName(item)}${item.inLaundry ? ', in der Wäsche' : ''}`}
        >
          <Image
            source={{ uri: item.imageUri }}
            style={styles.itemImage}
            contentFit="cover"
            recyclingKey={item.id}
            accessibilityIgnoresInvertColors
          />
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryIcon}>{getCategoryById(item.category).icon}</Text>
          </View>
          {item.inLaundry && (
            <View style={styles.laundryBadge}>
              <Text style={styles.laundryIcon}>🧺</Text>
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

export const OutfitItemsRow = memo(OutfitItemsRowBase);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  itemWrap: {
    width: 66,
    height: 84,
  },
  itemImage: {
    width: '100%',
    height: '100%',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceMuted,
  },
  categoryBadge: {
    position: 'absolute',
    left: 3,
    bottom: 3,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryIcon: {
    fontSize: 11,
  },
  laundryBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: theme.colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: theme.colors.surface,
  },
  laundryIcon: {
    fontSize: 10,
  },
});
