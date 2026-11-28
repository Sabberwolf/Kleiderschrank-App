import { useCallback } from 'react';
import { useCloset } from '../context/ClosetContext';
import { showActionSheet } from '../ui/ActionSheet';
import { useToast } from '../ui/Toast';
import { hapticSelect, hapticSuccess } from '../utils/haptics';
import { formatDayLabel, recentPastDays } from '../utils/wearDates';
import { findWearEntryForDay } from '../utils/wearStats';

/**
 * Öffnet eine Auswahl der letzten Tage, um einen vergessenen Tragetag nachzutragen (oder
 * einen bereits eingetragenen wieder zu entfernen).
 */
export function useWearDayPicker(): (itemIds: string[], outfitId?: string) => void {
  const { wearLog, toggleWornOn } = useCloset();
  const showToast = useToast();

  return useCallback(
    (itemIds: string[], outfitId?: string) => {
      showActionSheet({
        title: 'An welchem Tag getragen?',
        message: 'Bereits eingetragene Tage sind markiert – antippen entfernt den Eintrag.',
        options: recentPastDays().map((dateISO) => {
          const label = formatDayLabel(dateISO);
          // "gestern" klein im Satz, ein Datum wie "Mo., 23.11." bleibt unverändert.
          const inSentence = /^[A-Za-zäöü]+$/.test(label) ? label.toLowerCase() : label;
          return {
            label,
            icon: 'calendar' as const,
            selected: findWearEntryForDay(wearLog, dateISO, itemIds, outfitId) !== undefined,
            onPress: () => {
              if (toggleWornOn(dateISO, itemIds, outfitId)) {
                hapticSuccess();
                showToast(`Für ${inSentence} eingetragen`);
              } else {
                hapticSelect();
                showToast(`Eintrag für ${inSentence} entfernt`);
              }
            },
          };
        }),
      });
    },
    [wearLog, toggleWornOn, showToast]
  );
}
