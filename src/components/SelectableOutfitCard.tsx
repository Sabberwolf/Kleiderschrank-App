import { Pressable, Text, View } from 'react-native';
import { makeStyles, useTheme } from '../theme';
import { Icon } from '../ui/Icon';
import type { ClothingItem } from '../types';
import { OutfitItemsRow } from './OutfitItemsRow';

interface Props {
  name?: string;
  items: ClothingItem[];
  selected: boolean;
  onPress: () => void;
}

/** Outfit-Karte zum An- und Abwählen, z. B. für die Outfits einer Reise. */
export function SelectableOutfitCard({ name, items, selected, onPress }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const hasLaundryItem = items.some((it) => it.inLaundry);
  return (
    <Pressable
      style={({ pressed }) => [styles.card, selected && styles.cardSelected, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={name || 'Outfit ohne Namen'}
    >
      <View style={styles.header}>
        <Text style={styles.name} numberOfLines={1}>
          {name || 'Outfit ohne Namen'}
        </Text>
        <View style={[styles.check, selected && styles.checkSelected]}>
          {selected && <Icon name="check" size={16} color={theme.colors.onPrimary} />}
        </View>
      </View>
      {hasLaundryItem && (
        <View style={styles.laundryHint}>
          <Icon name="basketOutline" size={14} color={theme.colors.dangerText} />
          <Text style={styles.laundryHintText}>Mindestens ein Teil ist in der Wäsche</Text>
        </View>
      )}
      <OutfitItemsRow items={items} />
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm + 4,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  cardSelected: {
    borderColor: theme.colors.travelText,
    backgroundColor: theme.colors.travelSoft,
  },
  pressed: {
    opacity: 0.8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  name: {
    flex: 1,
    fontSize: theme.font.body,
    fontWeight: '700',
    color: theme.colors.text,
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
  },
  checkSelected: {
    borderColor: theme.colors.travel,
    backgroundColor: theme.colors.travel,
  },
  laundryHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: theme.spacing.sm,
  },
  laundryHintText: {
    fontSize: theme.font.caption,
    fontWeight: '600',
    color: theme.colors.dangerText,
  },
}));
