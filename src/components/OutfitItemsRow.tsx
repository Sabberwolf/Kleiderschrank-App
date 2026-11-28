import { memo } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { getCategoryById } from '../data/categories';
import { makeStyles, useTheme } from '../theme';
import { Icon } from '../ui/Icon';
import type { ClothingItem } from '../types';
import { getItemDisplayName } from './ClothingCard';

function OutfitItemsRowBase({ items }: { items: ClothingItem[] }) {
  const theme = useTheme();
  const styles = useStyles();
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
            <Icon name={getCategoryById(item.category).icon} size={13} />
          </View>
          {item.inLaundry && (
            <View style={styles.laundryBadge}>
              <Icon name="basket" size={11} color={theme.colors.onPrimary} />
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

export const OutfitItemsRow = memo(OutfitItemsRowBase);

const useStyles = makeStyles((theme) => ({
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
    backgroundColor: theme.colors.imageChip,
    alignItems: 'center',
    justifyContent: 'center',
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
}));
