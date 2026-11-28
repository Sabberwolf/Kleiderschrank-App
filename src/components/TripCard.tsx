import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import { formatDateRangeShort } from '../utils/tripUtils';
import { useManualTap } from '../hooks/useManualTap';
import type { Trip } from '../types';

interface Props {
  trip: Trip;
  overlappingTrips: Trip[];
  onPress: () => void;
}

export function TripCard({ trip, overlappingTrips, onPress }: Props) {
  const { pressed, touchHandlers } = useManualTap(onPress);

  return (
    <View {...touchHandlers} style={[styles.card, pressed && styles.cardPressed]}>
      <View style={styles.headerRow}>
        <Text style={styles.name} numberOfLines={1}>
          {trip.name}
        </Text>
        <View style={styles.dateBadge}>
          <Text style={styles.dateBadgeText} numberOfLines={1}>
            {formatDateRangeShort(trip.startDate, trip.endDate)}
          </Text>
        </View>
      </View>
      {trip.destination ? (
        <Text style={styles.destination}>📍 {trip.destination}</Text>
      ) : null}
      <Text style={styles.outfitCount}>
        👗 {trip.outfitIds.length} Outfit{trip.outfitIds.length === 1 ? '' : 's'} ausgewählt
      </Text>
      {overlappingTrips.length > 0 && (
        <View style={styles.warning}>
          <Text style={styles.warningText}>
            ⚠️ Überschneidet sich mit „{overlappingTrips.map((t) => t.name).join(', ')}"
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
  },
  cardPressed: {
    opacity: 0.7,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.text,
    flexShrink: 1,
    flexGrow: 1,
    marginRight: theme.spacing.sm,
  },
  dateBadge: {
    flexShrink: 0,
    backgroundColor: theme.colors.travel,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 5,
  },
  dateBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 14,
  },
  destination: {
    fontSize: 13,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.xs,
  },
  outfitCount: {
    fontSize: 13,
    color: theme.colors.text,
  },
  warning: {
    marginTop: theme.spacing.sm,
    backgroundColor: '#FCE9E7',
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm,
  },
  warningText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.danger,
  },
});
