import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import {
  describeTripTiming,
  formatDateRangeShort,
  getTripDayCount,
  getTripStatus,
} from '../utils/tripUtils';
import { useManualTap } from '../hooks/useManualTap';
import type { Trip } from '../types';

interface Props {
  trip: Trip;
  overlappingTrips: Trip[];
  onPress: () => void;
}

function TripCardBase({ trip, overlappingTrips, onPress }: Props) {
  const { pressed, touchHandlers, accessibilityProps } = useManualTap(onPress);
  const status = getTripStatus(trip);
  const timing = describeTripTiming(trip);
  const dayCount = getTripDayCount(trip);
  const dateRange = formatDateRangeShort(trip.startDate, trip.endDate);

  return (
    <View
      {...touchHandlers}
      {...accessibilityProps}
      accessibilityLabel={`Reise ${trip.name}, ${dateRange}, ${timing}`}
      style={[styles.card, status === 'past' && styles.cardPast, pressed && styles.cardPressed]}
    >
      <View style={styles.headerRow}>
        <Text style={styles.name} numberOfLines={1}>
          {trip.name}
        </Text>
        <View
          style={[
            styles.timingBadge,
            status === 'active' && styles.timingBadgeActive,
            status === 'past' && styles.timingBadgePast,
          ]}
        >
          <Text
            style={[styles.timingBadgeText, status === 'past' && styles.timingBadgeTextPast]}
            numberOfLines={1}
          >
            {timing}
          </Text>
        </View>
      </View>
      <Text style={styles.meta}>
        📅 {dateRange} · {dayCount} Tag{dayCount === 1 ? '' : 'e'}
      </Text>
      {trip.destination ? (
        <Text style={styles.meta} numberOfLines={1}>
          📍 {trip.destination}
        </Text>
      ) : null}
      <Text style={styles.meta}>
        👗 {trip.outfitIds.length} Outfit{trip.outfitIds.length === 1 ? '' : 's'} geplant
      </Text>
      {overlappingTrips.length > 0 && (
        <View style={styles.warning}>
          <Text style={styles.warningText}>
            ⚠️ Überschneidet sich mit „{overlappingTrips.map((t) => t.name).join('“, „')}“
          </Text>
        </View>
      )}
    </View>
  );
}

export const TripCard = memo(TripCardBase);

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    gap: 3,
  },
  cardPast: {
    backgroundColor: theme.colors.surfaceMuted,
  },
  cardPressed: {
    opacity: 0.75,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
  },
  timingBadge: {
    flexShrink: 0,
    backgroundColor: theme.colors.travel,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: 4,
  },
  timingBadgeActive: {
    backgroundColor: theme.colors.success,
  },
  timingBadgePast: {
    backgroundColor: theme.colors.border,
  },
  timingBadgeText: {
    color: '#FFFFFF',
    fontSize: theme.font.caption,
    fontWeight: '700',
  },
  timingBadgeTextPast: {
    color: theme.colors.textMuted,
  },
  meta: {
    fontSize: theme.font.small,
    color: theme.colors.textMuted,
  },
  warning: {
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.dangerSoft,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm,
  },
  warningText: {
    fontSize: theme.font.caption,
    fontWeight: '600',
    color: theme.colors.danger,
  },
});
