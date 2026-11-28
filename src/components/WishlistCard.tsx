import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import type { WishlistItem } from '../types';
import { getCategoryById } from '../data/categories';
import { useManualTap } from '../hooks/useManualTap';
import { theme } from '../theme';

interface Props {
  item: WishlistItem;
  onPress?: () => void;
}

function formatPrice(price: number): string {
  return `${price.toFixed(2).replace('.', ',')} €`;
}

export function WishlistCard({ item, onPress }: Props) {
  const { pressed, touchHandlers } = useManualTap(onPress);
  const category = item.category ? getCategoryById(item.category) : undefined;

  return (
    <View {...touchHandlers} style={[styles.card, pressed && styles.cardPressed]}>
      <View style={styles.imageWrap}>
        <Image source={{ uri: item.imageUri }} style={styles.image} contentFit="cover" />
        {category && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{category.icon}</Text>
          </View>
        )}
        {item.price !== undefined && (
          <View style={styles.priceBadge}>
            <Text style={styles.priceBadgeText}>{formatPrice(item.price)}</Text>
          </View>
        )}
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {item.name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardPressed: {
    opacity: 0.7,
  },
  imageWrap: {
    width: '100%',
  },
  image: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: theme.colors.border,
  },
  badge: {
    position: 'absolute',
    top: theme.spacing.xs,
    left: theme.spacing.xs,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.pill,
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 14,
  },
  priceBadge: {
    position: 'absolute',
    bottom: theme.spacing.xs,
    right: theme.spacing.xs,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 3,
  },
  priceBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  name: {
    padding: theme.spacing.sm,
    fontSize: 13,
    fontWeight: '500',
    color: theme.colors.text,
  },
});
