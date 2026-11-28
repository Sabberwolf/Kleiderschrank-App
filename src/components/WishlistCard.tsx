import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import type { WishlistItem } from '../types';
import { getCategoryById } from '../data/categories';
import { useManualTap } from '../hooks/useManualTap';
import { makeStyles } from '../theme';
import { Icon } from '../ui/Icon';
import { formatPrice } from '../utils/validation';

interface Props {
  item: WishlistItem;
  onPress?: () => void;
  /** Zeigt oben rechts einen Menü-Button mit den Aktionen zu diesem Wunsch. */
  onMore?: () => void;
}

function WishlistCardBase({ item, onPress, onMore }: Props) {
  const styles = useStyles();
  const { pressed, touchHandlers, accessibilityProps } = useManualTap(onPress);
  const category = item.category ? getCategoryById(item.category) : undefined;
  const priceLabel = item.price !== undefined ? formatPrice(item.price) : null;

  return (
    <View>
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
            <View style={[styles.chip, styles.categoryChip]}>
              <Icon name={category.icon} size={16} />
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
              Shop-Link gespeichert
            </Text>
          ) : null}
        </View>
      </View>
      {onMore && (
        <Pressable
          onPress={onMore}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`Aktionen für ${item.name}`}
          style={({ pressed: morePressed }) => [
            styles.chip,
            styles.moreButton,
            morePressed && styles.cardPressed,
          ]}
        >
          <Icon name="more" size={18} />
        </Pressable>
      )}
    </View>
  );
}

export const WishlistCard = memo(WishlistCardBase);

const useStyles = makeStyles((theme) => ({
  card: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  cardPressed: {
    opacity: 0.7,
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
  chip: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.imageChip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryChip: {
    top: 8,
    left: 8,
  },
  moreButton: {
    top: 10,
    right: 10,
  },
  priceBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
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
}));
