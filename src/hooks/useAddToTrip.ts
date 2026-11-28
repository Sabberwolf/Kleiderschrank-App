import { useCallback } from 'react';
import { router } from 'expo-router';
import { useCloset } from '../context/ClosetContext';
import { showActionSheet } from '../ui/ActionSheet';
import { useToast } from '../ui/Toast';
import { formatDateRange, getTripStatus, sortTripsForDisplay } from '../utils/tripUtils';
import type { Trip } from '../types';

/**
 * Liefert eine Funktion, die Teile auf die Packliste einer Reise setzt. Gibt es mehrere
 * laufende/anstehende Reisen, wird nachgefragt; gibt es keine, wird das Anlegen angeboten.
 */
export function useAddToTrip(): (itemIds: string[]) => void {
  const { trips, addItemsToTrip } = useCloset();
  const showToast = useToast();

  return useCallback(
    (itemIds: string[]) => {
      if (itemIds.length === 0) return;
      const candidates = sortTripsForDisplay(trips).filter(
        (trip) => getTripStatus(trip) !== 'past'
      );

      const addTo = (trip: Trip) => {
        addItemsToTrip(trip.id, itemIds);
        showToast(
          `${itemIds.length} Teil${itemIds.length === 1 ? '' : 'e'} auf der Packliste „${trip.name}“`,
          {
            actionLabel: 'Ansehen',
            onAction: () => router.push({ pathname: '/trip/[id]', params: { id: trip.id } }),
          }
        );
      };

      if (candidates.length === 0) {
        showActionSheet({
          title: 'Noch keine Reise geplant',
          message: 'Packlisten gehören immer zu einer Reise. Lege zuerst eine Reise an.',
          options: [
            { label: 'Reise anlegen', icon: 'add', onPress: () => router.push('/create-trip') },
          ],
        });
      } else if (candidates.length === 1) {
        addTo(candidates[0]);
      } else {
        showActionSheet({
          title: 'Auf welche Packliste?',
          options: candidates.map((trip) => ({
            label: trip.name,
            detail: formatDateRange(trip.startDate, trip.endDate),
            icon: 'airplaneOutline',
            onPress: () => addTo(trip),
          })),
        });
      }
    },
    [trips, addItemsToTrip, showToast]
  );
}
