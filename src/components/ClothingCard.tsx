import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import type { ClothingItem } from '../types';
import { getCategoryById } from '../data/categories';
import { getSubcategoryLabel } from '../data/subcategories';
import { useManualTap } from '../hooks/useManualTap';
import { theme } from '../theme';
import {
  WASH_URGENCY_COLORS,
  WASH_URGENCY_LABELS,
  type WashUrgency,
} from '../utils/washUrgency';

interface Props {
  item: ClothingItem;
  onPress?: () => void;
  onLongPress?: () => void;
  selected?: boolean;
  /** Zeigt ein Auswahl-Häkchen an, auch wenn die Karte (noch) nicht ausgewählt ist. */
  selectable?: boolean;
  showStatusBadges?: boolean;
  washUrgency?: WashUrgency | null;
}

export function getItemDisplayName(item: ClothingItem): string {
  return (
    item.name ||
    getSubcategoryLabel(item.category, item.subcategory) ||
    getCategoryById(item.category).label
  );
}

function ClothingCardBase({
  item,
  onPress,
  onLongPress,
  selected = false,
  selectable = false,
  showStatusBadges = true,
  washUrgency,
}: Props) {
  const category = getCategoryById(item.category);
  const subcategoryLabel = getSubcategoryLabel(item.category, item.subcategory);
  const { pressed, touchHandlers, accessibilityProps } = useManualTap(onPress, onLongPress);
  const displayName = getItemDisplayName(item);
  const typeLabel = subcategoryLabel ?? category.label;
  // Die Art nur nennen, wenn sie nicht schon als Name angezeigt wird.
  const details = [typeLabel !== displayName ? typeLabel : null, item.size]
    .filter(Boolean)
    .join(' · ');
  const showUrgency = washUrgency && washUrgency !== 'green' && !item.inLaundry;

  const accessibilityLabel = [
    displayName,
    category.label,
    item.inLaundry ? 'in der Wäsche' : null,
    item.packedForTrip ? 'eingepackt' : null,
    showUrgency ? WASH_URGENCY_LABELS[washUrgency] : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <View
      {...touchHandlers}
      {...accessibilityProps}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={selectable ? { selected } : undefined}
      style={[styles.card, selected && styles.cardSelected, pressed && styles.cardPressed]}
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
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{category.icon}</Text>
        </View>
        {selectable ? (
          <View style={[styles.checkCircle, selected && styles.checkCircleSelected]}>
            {selected && <Text style={styles.checkMark}>✓</Text>}
          </View>
        ) : (
          <>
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
          </>
        )}
        {showUrgency && (
          <View style={[styles.urgencyPill, { backgroundColor: WASH_URGENCY_COLORS[washUrgency] }]}>
            <Text style={styles.urgencyText}>
              {washUrgency === 'red' ? 'Waschen' : 'Bald waschen'}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.textWrap}>
        <Text style={styles.name} numberOfLines={1}>
          {displayName}
        </Text>
        {details ? (
          <Text style={styles.details} numberOfLines={1}>
            {details}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export const ClothingCard = memo(ClothingCardBase);

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    // Rahmen statt Schatten: Die Wisch-Zeile schneidet ihren Inhalt ab, Schatten würden
    // dort abgeschnitten wirken.
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  cardSelected: {
    borderColor: theme.colors.primary,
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
  statusBadge: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    borderRadius: theme.radius.pill,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIcon: {
    fontSize: 13,
  },
  checkCircle: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(51, 38, 44, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleSelected: {
    backgroundColor: theme.colors.primary,
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  urgencyPill: {
    position: 'absolute',
    bottom: theme.spacing.sm,
    left: theme.spacing.sm,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 3,
  },
  urgencyText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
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
