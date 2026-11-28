import { theme } from '../theme';
import type { ClothingCategory, ClothingItem, WearLogEntry } from '../types';

export type WashUrgency = 'green' | 'yellow' | 'red';

interface Threshold {
  yellow: number;
  red: number;
}

const THRESHOLDS: Partial<Record<ClothingCategory, Threshold>> = {
  oberteil: { yellow: 1, red: 2 },
  kleid: { yellow: 1, red: 2 },
  rock: { yellow: 2, red: 4 },
  hose: { yellow: 3, red: 5 },
  jacke: { yellow: 6, red: 10 },
  accessoire: { yellow: 10, red: 20 },
};

export function getWearsSinceWash(item: ClothingItem, wearLog: WearLogEntry[]): number {
  const since = item.lastWashedAt ?? item.createdAt;
  return wearLog.filter(
    (entry) => entry.itemIds.includes(item.id) && entry.createdAt > since
  ).length;
}

/** Ampelfarbe anhand der Anzahl Tragevorgänge seit der letzten Wäsche. */
export function getWashUrgencyForWears(
  category: ClothingCategory,
  wearsSinceWash: number
): WashUrgency | null {
  const threshold = THRESHOLDS[category];
  if (!threshold) return null;
  if (wearsSinceWash >= threshold.red) return 'red';
  if (wearsSinceWash >= threshold.yellow) return 'yellow';
  return 'green';
}

export function getWashUrgency(item: ClothingItem, wearLog: WearLogEntry[]): WashUrgency | null {
  return getWashUrgencyForWears(item.category, getWearsSinceWash(item, wearLog));
}

export const WASH_URGENCY_COLORS: Record<WashUrgency, string> = {
  green: theme.colors.success,
  yellow: theme.colors.warning,
  red: theme.colors.danger,
};

export const WASH_URGENCY_LABELS: Record<WashUrgency, string> = {
  green: 'Frisch',
  yellow: 'Bald waschen',
  red: 'Waschen empfohlen',
};
