import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import type { WishlistItem } from '../types';
import { getCategoryById } from '../data/categories';
import { useManualTap } from '../hooks/useManualTap';
import { theme } from '../theme';
import { formatPrice } from '../utils/validation';

interface Props {
  item: WishlistItem;
  onPress?: () => void;
}

function WishlistCardBase({ item, onPress }: Props) {
  const { pressed, touchHandlers, accessibilityProps } = useManualTap(onPress);
  const category = item.category ? getCategoryById(item.category) : undefined;
  const priceLabel = item.price !== undefined ? formatPrice(item.price) : null;

  return (
    <View
      {...touchHandlers}
      {...accessibilityProps}
      accessibilityLabel={[item.name, priceLabel].filter(Boolean).join(', ')}
      style={[styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.imageWrap}>
        <Image
          source={{ uri: item.imageUri }}
          style={styles.image}
          contentFit="cover"
          recyclingKey={item.id}
          transition={120}
          accessibilityIgnoresInvertColors
        />
        {category && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{category.icon}</Text>
          </View>
        )}
        {priceLabel && (
          <View style={styles.priceBadge}>
            <Text style={styles.priceBadgeText}>{priceLabel}</Text>
          </View>
        )}
      </View>
      <View style={styles.textWrap}>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        {item.link ? (
          <Text style={styles.details} numberOfLines={1}>
            🔗 Shop-Link gespeichert
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export const WishlistCard = memo(WishlistCardBase);

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  cardPressed: {
    opacity: 0.75,
  },
  imageWrap: {
    width: '100%',
    borderTopLeftRadius: theme.radius.md - 2,
    borderTopRightRadius: theme.radius.md - 2,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    aspectRatio: 3 / 4,
    backgroundColor: theme.colors.surfaceMuted,
  },
  badge: {
    position: 'absolute',
    top: theme.spacing.sm,
    left: theme.spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: theme.radius.pill,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 14,
  },
  priceBadge: {
    position: 'absolute',
    bottom: theme.spacing.sm,
    right: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: 4,
  },
  priceBadgeText: {
    color: theme.colors.onPrimary,
    fontSize: theme.font.caption,
    fontWeight: '700',
  },
  textWrap: {
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.sm,
    minHeight: 50,
    justifyContent: 'center',
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
  details: {
    marginTop: 1,
    fontSize: theme.font.caption,
    color: theme.colors.textMuted,
  },
});
