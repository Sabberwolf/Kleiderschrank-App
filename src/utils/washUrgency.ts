import type { ThemeColors } from '../theme';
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
  unterwaesche: { yellow: 1, red: 1 },
};

/**
 * Manche Arten werden deutlich öfter getragen, bevor sie in die Wäsche müssen, als der
 * Rest ihrer Kategorie – ein Pullover über dem T-Shirt etwa oder eine Jeans.
 */
const SUBCATEGORY_THRESHOLDS: Record<string, Threshold> = {
  pullover: { yellow: 3, red: 5 },
  hoodie: { yellow: 3, red: 5 },
  jeans: { yellow: 5, red: 8 },
  strickjacke: { yellow: 4, red: 7 },
  schlafanzug: { yellow: 3, red: 5 },
  bademode: { yellow: 2, red: 3 },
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
  wearsSinceWash: number,
  subcategory?: string
): WashUrgency | null {
  const threshold =
    (subcategory ? SUBCATEGORY_THRESHOLDS[subcategory] : undefined) ?? THRESHOLDS[category];
  if (!threshold) return null;
  if (wearsSinceWash >= threshold.red) return 'red';
  if (wearsSinceWash >= threshold.yellow) return 'yellow';
  return 'green';
}

export function getWashUrgency(item: ClothingItem, wearLog: WearLogEntry[]): WashUrgency | null {
  return getWashUrgencyForWears(
    item.category,
    getWearsSinceWash(item, wearLog),
    item.subcategory
  );
}

/** Farb-Token je Ampelstufe; die konkrete Farbe hängt vom aktiven Farbschema ab. */
export const WASH_URGENCY_COLOR_KEYS: Record<WashUrgency, keyof ThemeColors> = {
  green: 'successText',
  yellow: 'warningText',
  red: 'dangerText',
};

export const WASH_URGENCY_LABELS: Record<WashUrgency, string> = {
  green: 'Frisch',
  yellow: 'Bald waschen',
  red: 'Waschen empfohlen',
};
