import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import type { ClothingItem } from '../types';
import { getCategoryById } from '../data/categories';
import { getSubcategoryLabel } from '../data/subcategories';
import { useManualTap } from '../hooks/useManualTap';
import { theme } from '../theme';
import { WASH_URGENCY_COLORS, type WashUrgency } from '../utils/washUrgency';

interface Props {
  item: ClothingItem;
  onPress?: () => void;
  selected?: boolean;
  showStatusBadges?: boolean;
  washUrgency?: WashUrgency | null;
}

export function ClothingCard({
  item,
  onPress,
  selected,
  showStatusBadges = true,
  washUrgency,
}: Props) {
  const category = getCategoryById(item.category);
  const subcategoryLabel = getSubcategoryLabel(item.category, item.subcategory);
  const { pressed, touchHandlers } = useManualTap(onPress);

  return (
    <View
      {...touchHandlers}
      style={[styles.card, selected && styles.cardSelected, pressed && styles.cardPressed]}
    >
      <View style={styles.imageWrap}>
        <Image source={{ uri: item.imageUri }} style={styles.image} contentFit="cover" />
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{category.icon}</Text>
        </View>
        {showStatusBadges && item.inLaundry && (
          <View style={[styles.statusBadge, { backgroundColor: theme.colors.danger }]}>
            <Text style={styles.statusIcon}>🧺</Text>
          </View>
        )}
        {showStatusBadges && item.packedForTrip && !item.inLaundry && (
          <View style={[styles.statusBadge, { backgroundColor: theme.colors.travel }]}>
            <Text style={styles.statusIcon}>🧳</Text>
          </View>
        )}
        {washUrgency && !item.inLaundry && (
          <View
            style={[styles.urgencyDot, { backgroundColor: WASH_URGENCY_COLORS[washUrgency] }]}
          />
        )}
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {item.name || subcategoryLabel || category.label}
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
  cardSelected: {
    borderColor: theme.colors.primary,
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
  statusBadge: {
    position: 'absolute',
    top: theme.spacing.xs,
    right: theme.spacing.xs,
    borderRadius: theme.radius.pill,
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIcon: {
    fontSize: 13,
  },
  urgencyDot: {
    position: 'absolute',
    bottom: theme.spacing.xs,
    left: theme.spacing.xs,
    width: 14,
    height: 14,
    borderRadius: theme.radius.pill,
    borderWidth: 2,
    borderColor: theme.colors.surface,
  },
  name: {
    padding: theme.spacing.sm,
    fontSize: 13,
    fontWeight: '500',
    color: theme.colors.text,
  },
});
