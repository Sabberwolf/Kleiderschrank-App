import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import type { ClothingItem } from '../types';
import { getCategoryById } from '../data/categories';
import { getSubcategoryLabel } from '../data/subcategories';
import { useManualTap } from '../hooks/useManualTap';
import { makeStyles, useTheme } from '../theme';
import { Icon } from '../ui/Icon';
import {
  WASH_URGENCY_COLOR_KEYS,
  WASH_URGENCY_LABELS,
  type WashUrgency,
} from '../utils/washUrgency';

interface Props {
  item: ClothingItem;
  onPress?: () => void;
  onLongPress?: () => void;
  /** Zeigt oben rechts einen Menü-Button und öffnet damit die Aktionen zu diesem Teil. */
  onMore?: () => void;
  selected?: boolean;
  /** Zeigt ein Auswahl-Häkchen an, auch wenn die Karte (noch) nicht ausgewählt ist. */
  selectable?: boolean;
  showStatusBadges?: boolean;
  /** Liegt das Teil für eine anstehende Reise bereits im Koffer? */
  packed?: boolean;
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
  onMore,
  selected = false,
  selectable = false,
  showStatusBadges = true,
  packed = false,
  washUrgency,
}: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const category = getCategoryById(item.category);
  const subcategoryLabel = getSubcategoryLabel(item.category, item.subcategory);
  const { pressed, touchHandlers, accessibilityProps } = useManualTap(onPress, onLongPress);
  const displayName = getItemDisplayName(item);
  const typeLabel = subcategoryLabel ?? category.label;
  // Die Art nur nennen, wenn sie nicht schon als Name angezeigt wird.
  const details = [typeLabel !== displayName ? typeLabel : null, item.size]
    .filter(Boolean)
    .join(' · ');
  const urgency = washUrgency && washUrgency !== 'green' && !item.inLaundry ? washUrgency : null;
  const showLaundry = showStatusBadges && item.inLaundry;
  const showPacked = showStatusBadges && packed && !item.inLaundry;

  const accessibilityLabel = [
    displayName,
    category.label,
    item.inLaundry ? 'in der Wäsche' : null,
    packed ? 'im Koffer' : null,
    urgency ? WASH_URGENCY_LABELS[urgency] : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <View>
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
          <View style={[styles.chip, styles.topLeft]}>
            <Icon name={category.icon} size={16} />
          </View>
          {selectable && (
            <View style={[styles.checkCircle, styles.topRight, selected && styles.checkCircleSelected]}>
              {selected && <Icon name="check" size={18} color={theme.colors.onPrimary} />}
            </View>
          )}
          {urgency && (
            // Bewusst nur ein kleiner farbiger Tropfen statt eines Text-Labels: Der Hinweis
            // soll auffindbar sein, ohne dass jede zweite Karte ein rotes Etikett trägt.
            <View style={[styles.chip, styles.bottomLeft]}>
              <Icon
                name="water"
                size={15}
                color={theme.colors[WASH_URGENCY_COLOR_KEYS[urgency]]}
              />
            </View>
          )}
          {(showLaundry || showPacked) && (
            <View
              style={[
                styles.chip,
                styles.bottomRight,
                { backgroundColor: showLaundry ? theme.colors.danger : theme.colors.travel },
              ]}
            >
              <Icon
                name={showLaundry ? 'basket' : 'airplane'}
                size={15}
                color={theme.colors.onPrimary}
              />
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
      {onMore && !selectable && (
        // Liegt bewusst NEBEN der Karte im Baum (nicht darin): So löst ein Tipp auf das
        // Menü nicht zusätzlich die Karte selbst aus.
        <Pressable
          onPress={onMore}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`Aktionen für ${displayName}`}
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

export const ClothingCard = memo(ClothingCardBase);

const CHIP_SIZE = 28;
const INSET = 8;

const useStyles = makeStyles((theme) => ({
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
    borderColor: theme.colors.primaryText,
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
    width: CHIP_SIZE,
    height: CHIP_SIZE,
    borderRadius: CHIP_SIZE / 2,
    backgroundColor: theme.colors.imageChip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topLeft: {
    top: INSET,
    left: INSET,
  },
  topRight: {
    top: INSET,
    right: INSET,
  },
  bottomLeft: {
    bottom: INSET,
    left: INSET,
  },
  bottomRight: {
    bottom: INSET,
    right: INSET,
  },
  moreButton: {
    // +2 gleicht den Kartenrahmen aus, damit der Button bündig zu den Plaketten sitzt.
    top: INSET + 2,
    right: INSET + 2,
  },
  checkCircle: {
    position: 'absolute',
    width: CHIP_SIZE,
    height: CHIP_SIZE,
    borderRadius: CHIP_SIZE / 2,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleSelected: {
    backgroundColor: theme.colors.primary,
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
