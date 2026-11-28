import { useCallback, useMemo } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { ClothingCard } from '../../src/components/ClothingCard';
import { SwipeableRow } from '../../src/components/SwipeableRow';
import { TripCard } from '../../src/components/TripCard';
import { findOverlappingTrips, sortTripsForDisplay } from '../../src/utils/tripUtils';
import { theme } from '../../src/theme';
import { Button } from '../../src/ui/Button';
import { EmptyState } from '../../src/ui/EmptyState';
import { LoadingView } from '../../src/ui/LoadingView';
import { ui } from '../../src/ui/styles';
import { useToast } from '../../src/ui/Toast';
import type { ClothingItem, Trip } from '../../src/types';

function openPicker() {
  router.push({ pathname: '/pick-items', params: { target: 'vacation' } });
}

export default function VacationScreen() {
  const { trips, vacationItems, unpackItems, deleteTrip, isLoading } = useCloset();
  const showToast = useToast();

  const sortedTrips = useMemo(() => sortTripsForDisplay(trips), [trips]);

  function handleDeleteTrip(trip: Trip) {
    Alert.alert('Reise löschen', `Möchtest du „${trip.name}“ wirklich löschen?`, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Löschen', style: 'destructive', onPress: () => deleteTrip(trip.id) },
    ]);
  }

  function handleUnpackAll() {
    const count = vacationItems.length;
    Alert.alert(
      'Koffer auspacken?',
      `${count} Kleidungsstück${count === 1 ? '' : 'e'} werden wieder ausgepackt.`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Alles auspacken',
          onPress: () => {
            unpackItems(vacationItems.map((it) => it.id));
            showToast('Koffer ausgepackt');
          },
        },
      ]
    );
  }

  const renderItem = useCallback(
    ({ item }: { item: ClothingItem }) => (
      <View style={ui.gridCell}>
        <SwipeableRow
          actions={[
            {
              key: 'unpack',
              label: 'Auspacken',
              icon: '📤',
              color: theme.colors.success,
              onPress: () => unpackItems([item.id]),
            },
          ]}
        >
          <ClothingCard
            item={item}
            showStatusBadges={false}
            onPress={() => router.push({ pathname: '/item/[id]', params: { id: item.id } })}
          />
        </SwipeableRow>
      </View>
    ),
    [unpackItems]
  );

  if (isLoading) {
    return <LoadingView />;
  }

  return (
    <View style={ui.screen}>
      <FlatList
        data={vacationItems}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={ui.gridRow}
        contentContainerStyle={ui.gridList}
        ListHeaderComponent={
          <View>
            <View style={styles.sectionHeader}>
              <Text style={ui.sectionTitle}>Meine Reisen</Text>
              <Button
                label="Reise"
                icon="+"
                variant="travel"
                size="sm"
                onPress={() => router.push('/create-trip')}
                accessibilityLabel="Reise hinzufügen"
              />
            </View>

            {sortedTrips.length === 0 ? (
              <EmptyState
                compact
                icon="🧳"
                title="Noch keine Reise geplant"
                description="Lege eine Reise an und erhalte Wettervorhersage und Packvorschläge."
                actionLabel="Reise planen"
                onAction={() => router.push('/create-trip')}
              />
            ) : (
              sortedTrips.map((trip) => (
                <View key={trip.id} style={styles.tripWrap}>
                  <SwipeableRow
                    actions={[
                      {
                        key: 'delete',
                        label: 'Löschen',
                        icon: '🗑️',
                        color: theme.colors.danger,
                        onPress: () => handleDeleteTrip(trip),
                      },
                    ]}
                  >
                    <TripCard
                      trip={trip}
                      overlappingTrips={findOverlappingTrips(
                        trips,
                        trip.startDate,
                        trip.endDate,
                        trip.id
                      )}
                      onPress={() =>
                        router.push({ pathname: '/trip/[id]', params: { id: trip.id } })
                      }
                    />
                  </SwipeableRow>
                </View>
              ))
            )}

            <View style={[styles.sectionHeader, styles.packedHeader]}>
              <Text style={ui.sectionTitle}>
                Im Koffer{vacationItems.length > 0 ? ` (${vacationItems.length})` : ''}
              </Text>
              <View style={styles.headerActions}>
                {vacationItems.length > 0 && (
                  <Button
                    label="Auspacken"
                    variant="secondary"
                    size="sm"
                    onPress={handleUnpackAll}
                    accessibilityLabel="Alles auspacken"
                  />
                )}
                <Button
                  label="Kleidung"
                  icon="+"
                  variant="travel"
                  size="sm"
                  onPress={openPicker}
                  accessibilityLabel="Kleidung einpacken"
                />
              </View>
            </View>
            {vacationItems.length > 0 && (
              <Text style={[ui.hint, styles.hint]}>Nach links wischen zum Auspacken.</Text>
            )}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            compact
            icon="👕"
            title="Der Koffer ist noch leer"
            description="Packe einzelne Teile ein oder übernimm einen Packvorschlag in einer Reise."
            actionLabel="Kleidung einpacken"
            onAction={openPicker}
          />
        }
        renderItem={renderItem}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  packedHeader: {
    marginTop: theme.spacing.lg,
  },
  headerActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  tripWrap: {
    marginBottom: theme.spacing.sm + 4,
  },
  hint: {
    marginTop: -theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
});
