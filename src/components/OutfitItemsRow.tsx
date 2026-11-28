import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { getCategoryById } from '../data/categories';
import { theme } from '../theme';
import type { ClothingItem } from '../types';

export function OutfitItemsRow({ items }: { items: ClothingItem[] }) {
  return (
    <View style={styles.row}>
      {items.map((item) => (
        <View key={item.id} style={styles.itemWrap}>
          <View>
            <Image
              source={{ uri: item.imageUri }}
              style={styles.itemImage}
              contentFit="cover"
            />
            {item.inLaundry && (
              <View style={styles.laundryBadge}>
                <Text style={styles.laundryIcon}>🧺</Text>
              </View>
            )}
          </View>
          <Text style={styles.itemLabel} numberOfLines={1}>
            {getCategoryById(item.category).icon}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  itemWrap: {
    alignItems: 'center',
    width: 72,
  },
  itemImage: {
    width: 64,
    height: 64,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.border,
  },
  itemLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  laundryBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: theme.radius.pill,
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
