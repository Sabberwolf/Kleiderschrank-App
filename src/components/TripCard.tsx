import { memo } from 'react';
import { Text, View } from 'react-native';
import { makeStyles, useTheme } from '../theme';
import { Icon, type IconName } from '../ui/Icon';
import type { PackingProgress } from '../utils/packing';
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
  progress: PackingProgress;
  onPress: () => void;
}

function TripCardBase({ trip, overlappingTrips, progress, onPress }: Props) {
  const theme = useTheme();
  const styles = useStyles();
  const { pressed, touchHandlers, accessibilityProps } = useManualTap(onPress);
  const status = getTripStatus(trip);
  const timing = describeTripTiming(trip);
  const dayCount = getTripDayCount(trip);
  const dateRange = formatDateRangeShort(trip.startDate, trip.endDate);
  const allPacked = progress.total > 0 && progress.packed === progress.total;
  const packingLabel =
    progress.total === 0
      ? 'Packliste noch leer'
      : `${progress.packed} von ${progress.total} Teilen eingepackt`;

  return (
    <View
      {...touchHandlers}
      {...accessibilityProps}
      accessibilityLabel={`Reise ${trip.name}, ${dateRange}, ${timing}, ${packingLabel}`}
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
      <Meta icon="calendar" text={`${dateRange} · ${dayCount} Tag${dayCount === 1 ? '' : 'e'}`} />
      {trip.destination ? <Meta icon="location" text={trip.destination} /> : null}
      <Meta
        icon="sparklesOutline"
        text={`${trip.outfitIds.length} Outfit${trip.outfitIds.length === 1 ? '' : 's'} geplant`}
      />
      {status !== 'past' && (
        <View style={styles.packing}>
          <View style={styles.packingLine}>
            <Icon
              name={allPacked ? 'checkCircle' : 'suitcase'}
              size={15}
              color={allPacked ? theme.colors.successText : theme.colors.travelText}
            />
            <Text style={styles.packingText}>{packingLabel}</Text>
          </View>
          {progress.total > 0 && (
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  allPacked && styles.barFillDone,
                  { width: `${(progress.packed / progress.total) * 100}%` },
                ]}
              />
            </View>
          )}
        </View>
      )}
      {overlappingTrips.length > 0 && (
        <View style={styles.warning}>
          <Icon name="warning" size={15} color={theme.colors.dangerText} />
          <Text style={styles.warningText}>
            Überschneidet sich mit „{overlappingTrips.map((t) => t.name).join('“, „')}“
          </Text>
        </View>
      )}
    </View>
  );
}

function Meta({ icon, text }: { icon: IconName; text: string }) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.metaRow}>
      <Icon name={icon} size={14} color={theme.colors.textMuted} />
      <Text style={styles.meta} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

export const TripCard = memo(TripCardBase);

const useStyles = makeStyles((theme) => ({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    gap: 4,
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
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  meta: {
    flex: 1,
    fontSize: theme.font.small,
    color: theme.colors.textMuted,
  },
  packing: {
    marginTop: theme.spacing.sm,
    gap: 6,
  },
  packingLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  packingText: {
    fontSize: theme.font.small,
    fontWeight: '600',
    color: theme.colors.text,
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.surfaceMuted,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: theme.colors.travel,
  },
  barFillDone: {
    backgroundColor: theme.colors.success,
  },
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.dangerSoft,
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm,
  },
  warningText: {
    flex: 1,
    fontSize: theme.font.caption,
    fontWeight: '600',
    color: theme.colors.dangerText,
  },
}));
