import { useMemo } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { SwipeableRow } from '../../src/components/SwipeableRow';
import { TripCard } from '../../src/components/TripCard';
import { buildPackingList, getPackingProgress } from '../../src/utils/packing';
import {
  findOverlappingTrips,
  getTripStatus,
  sortTripsForDisplay,
} from '../../src/utils/tripUtils';
import { makeStyles, useTheme } from '../../src/theme';
import { EmptyState } from '../../src/ui/EmptyState';
import { Fab } from '../../src/ui/Fab';
import { LoadingView } from '../../src/ui/LoadingView';
import { useUi } from '../../src/ui/styles';
import type { Trip } from '../../src/types';

export default function VacationScreen() {
  const { trips, outfitsById, itemsById, deleteTrip, isLoading } = useCloset();
  const theme = useTheme();
  const styles = useStyles();
  const ui = useUi();

  const { current, past } = useMemo(() => {
    const sorted = sortTripsForDisplay(trips).map((trip) => ({
      trip,
      progress: getPackingProgress(buildPackingList(trip, outfitsById, itemsById)),
      overlapping: findOverlappingTrips(trips, trip.startDate, trip.endDate, trip.id),
    }));
    return {
      current: sorted.filter((entry) => getTripStatus(entry.trip) !== 'past'),
      past: sorted.filter((entry) => getTripStatus(entry.trip) === 'past'),
    };
  }, [trips, outfitsById, itemsById]);

  function handleDeleteTrip(trip: Trip) {
    Alert.alert(
      'Reise löschen',
      `Möchtest du „${trip.name}“ mitsamt Packliste wirklich löschen? Deine Kleidungsstücke und Outfits bleiben erhalten.`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        { text: 'Löschen', style: 'destructive', onPress: () => deleteTrip(trip.id) },
      ]
    );
  }

  if (isLoading) {
    return <LoadingView />;
  }

  if (trips.length === 0) {
    return (
      <View style={ui.screen}>
        <EmptyState
          icon="airplaneOutline"
          title="Noch keine Reise geplant"
          description="Lege eine Reise an: Du bekommst die Wettervorhersage fürs Ziel, Outfit-Vorschläge und eine Packliste zum Abhaken."
          actionLabel="Reise planen"
          onAction={() => router.push('/create-trip')}
        />
      </View>
    );
  }

  const renderTrip = ({ trip, progress, overlapping }: (typeof current)[number]) => (
    <View key={trip.id} style={styles.tripWrap}>
      <SwipeableRow
        actions={[
          {
            key: 'delete',
            label: 'Löschen',
            icon: 'trash',
            color: theme.colors.danger,
            onPress: () => handleDeleteTrip(trip),
          },
        ]}
      >
        <TripCard
          trip={trip}
          overlappingTrips={overlapping}
          progress={progress}
          onPress={() => router.push({ pathname: '/trip/[id]', params: { id: trip.id } })}
        />
      </SwipeableRow>
    </View>
  );

  return (
    <View style={ui.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        {current.length === 0 ? (
          <EmptyState
            compact
            icon="airplaneOutline"
            title="Keine anstehende Reise"
            description="Plane die nächste Reise, um Outfits auszuwählen und die Packliste abzuhaken."
            actionLabel="Reise planen"
            onAction={() => router.push('/create-trip')}
            style={styles.emptyCurrent}
          />
        ) : (
          current.map(renderTrip)
        )}

        {past.length > 0 && (
          <>
            <Text style={[ui.sectionTitle, styles.pastTitle]} accessibilityRole="header">
              Vergangene Reisen
            </Text>
            {past.map(renderTrip)}
          </>
        )}
        <Text style={[ui.hint, styles.hint]}>
          Tippe eine Reise an, um Packliste und Wetter zu sehen. Nach links wischen zum Löschen.
        </Text>
      </ScrollView>
      <Fab
        label="Reise"
        accessibilityLabel="Reise hinzufügen"
        onPress={() => router.push('/create-trip')}
      />
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  content: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl * 3,
  },
  tripWrap: {
    marginBottom: theme.spacing.sm + 4,
  },
  emptyCurrent: {
    marginBottom: theme.spacing.sm,
  },
  pastTitle: {
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm + 4,
  },
  hint: {
    textAlign: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
  },
}));
