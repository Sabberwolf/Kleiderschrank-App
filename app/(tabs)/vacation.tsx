import { useMemo } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useCloset } from '../../src/context/ClosetContext';
import { ClothingCard } from '../../src/components/ClothingCard';
import { SwipeableRow } from '../../src/components/SwipeableRow';
import { TripCard } from '../../src/components/TripCard';
import { findOverlappingTrips } from '../../src/utils/tripUtils';
import { theme } from '../../src/theme';
import type { Trip } from '../../src/types';

export default function VacationScreen() {
  const { trips, vacationItems, togglePacked, deleteTrip, isLoading } = useCloset();

  const sortedTrips = useMemo(
    () => [...trips].sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [trips]
  );

  function handleDeleteTrip(trip: Trip) {
    Alert.alert('Reise löschen', `Möchtest du „${trip.name}" wirklich löschen?`, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Löschen', style: 'destructive', onPress: () => deleteTrip(trip.id) },
    ]);
  }

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <Text style={styles.mutedText}>Lade…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={vacationItems}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            <View style={styles.topBar}>
              <Text style={styles.sectionTitle}>Meine Reisen</Text>
              <Pressable
                style={styles.addTripButton}
                onPress={() => router.push('/create-trip')}
              >
                <Text style={styles.addButtonText}>+ Reise hinzufügen</Text>
              </Pressable>
            </View>

            {sortedTrips.length === 0 ? (
              <Text style={styles.emptyText}>
                Noch keine Reise geplant. Tippe auf "+ Reise hinzufügen".
              </Text>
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

            <View style={[styles.topBar, styles.packedTopBar]}>
              <Text style={styles.sectionTitle}>Eingepackte Kleidung</Text>
              <Pressable
                style={styles.addButton}
                onPress={() =>
                  router.push({ pathname: '/pick-items', params: { target: 'vacation' } })
                }
              >
                <Text style={styles.addButtonText}>+ Kleidung hinzufügen</Text>
              </Pressable>
            </View>
            <Text style={styles.hint}>Nach links wischen: Auspacken</Text>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            Noch nichts eingepackt. Tippe auf "+ Kleidung hinzufügen".
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.cardWrap}>
            <SwipeableRow
              actions={[
                {
                  key: 'unpack',
                  label: 'Auspacken',
                  icon: '📤',
                  color: theme.colors.success,
                  onPress: () => togglePacked(item.id),
                },
              ]}
            >
              <ClothingCard
                item={item}
                showStatusBadges={false}
                onPress={() =>
                  router.push({ pathname: '/item/[id]', params: { id: item.id } })
                }
              />
            </SwipeableRow>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xl,
  },
  mutedText: {
    color: theme.colors.textMuted,
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.text,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  packedTopBar: {
    marginTop: theme.spacing.lg,
  },
  hint: {
    fontSize: 11,
    color: theme.colors.textMuted,
    marginBottom: theme.spacing.sm,
  },
  addTripButton: {
    backgroundColor: theme.colors.travel,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.pill,
  },
  addButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.pill,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  list: {
    padding: theme.spacing.md,
  },
  row: {
    justifyContent: 'space-between',
  },
  cardWrap: {
    width: '47%',
    marginBottom: theme.spacing.md,
  },
  tripWrap: {
    marginBottom: theme.spacing.md,
  },
});
