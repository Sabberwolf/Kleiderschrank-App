import type { ClothingItem, Outfit, Trip } from '../types';
import { toISODate } from './tripUtils';

export interface PackingEntry {
  item: ClothingItem;
  packed: boolean;
  /** Namen der geplanten Outfits, zu denen das Teil gehört. Leer bei einzeln ergänzten Teilen. */
  outfitNames: string[];
  /** `true`, wenn das Teil (auch) einzeln auf die Liste gesetzt wurde und entfernt werden kann. */
  manual: boolean;
}

/**
 * Baut die Packliste einer Reise: alle Teile der geplanten Outfits plus einzeln ergänzte
 * Teile – jedes Teil genau einmal, in stabiler Reihenfolge.
 */
export function buildPackingList(
  trip: Pick<Trip, 'outfitIds' | 'packItemIds' | 'packedItemIds'>,
  outfitsById: Map<string, Outfit>,
  itemsById: Map<string, ClothingItem>
): PackingEntry[] {
  const packed = new Set(trip.packedItemIds);
  const manual = new Set(trip.packItemIds);
  const entries = new Map<string, PackingEntry>();

  const ensure = (itemId: string): PackingEntry | undefined => {
    const existing = entries.get(itemId);
    if (existing) return existing;
    const item = itemsById.get(itemId);
    if (!item) return undefined;
    const entry: PackingEntry = {
      item,
      packed: packed.has(itemId),
      outfitNames: [],
      manual: manual.has(itemId),
    };
    entries.set(itemId, entry);
    return entry;
  };

  trip.outfitIds.forEach((outfitId, index) => {
    const outfit = outfitsById.get(outfitId);
    if (!outfit) return;
    const outfitName = outfit.name || `Outfit ${index + 1}`;
    for (const itemId of outfit.itemIds) {
      ensure(itemId)?.outfitNames.push(outfitName);
    }
  });
  for (const itemId of trip.packItemIds) {
    ensure(itemId);
  }

  return [...entries.values()];
}

export interface PackingProgress {
  total: number;
  packed: number;
}

export function getPackingProgress(entries: PackingEntry[]): PackingProgress {
  return { total: entries.length, packed: entries.filter((entry) => entry.packed).length };
}

/**
 * IDs aller Teile, die für eine laufende oder anstehende Reise bereits im Koffer liegen.
 * Maßgeblich ist die tatsächliche Packliste: Wird ein Outfit wieder abgewählt, gelten seine
 * Teile nicht länger als eingepackt.
 */
export function getPackedItemIds(
  trips: Trip[],
  outfitsById: Map<string, Outfit>,
  itemsById: Map<string, ClothingItem>,
  now: Date = new Date()
): Set<string> {
  const today = toISODate(now);
  const ids = new Set<string>();
  for (const trip of trips) {
    if (trip.endDate < today) continue;
    for (const entry of buildPackingList(trip, outfitsById, itemsById)) {
      if (entry.packed) ids.add(entry.item.id);
    }
  }
  return ids;
}

/**
 * Überführt den früheren globalen Koffer auf die Packliste einer Reise: bevorzugt die nächste
 * laufende/anstehende, sonst die jüngste vergangene. Gibt `null` zurück, wenn es keine Reise
 * gibt – dann muss der Aufrufer eine anlegen.
 */
export function assignLegacyPackedItems(
  trips: Trip[],
  legacyPackedItemIds: string[],
  now: Date = new Date()
): Trip[] | null {
  if (legacyPackedItemIds.length === 0) return trips;
  if (trips.length === 0) return null;
  const today = toISODate(now);
  const current = trips
    .filter((trip) => trip.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  const target =
    current ?? [...trips].sort((a, b) => b.endDate.localeCompare(a.endDate))[0];
  return trips.map((trip) =>
    trip.id === target.id
      ? {
          ...trip,
          packItemIds: [...new Set([...trip.packItemIds, ...legacyPackedItemIds])],
          packedItemIds: [...new Set([...trip.packedItemIds, ...legacyPackedItemIds])],
        }
      : trip
  );
}

const PACKING_BADGE_WINDOW_DAYS = 7;

/**
 * Anzahl der noch nicht eingepackten Teile für Reisen, die gerade laufen oder in den
 * nächsten Tagen beginnen – als Erinnerung im Tab-Symbol.
 */
export function countItemsLeftToPack(
  trips: Trip[],
  outfitsById: Map<string, Outfit>,
  itemsById: Map<string, ClothingItem>,
  now: Date = new Date()
): number {
  const today = toISODate(now);
  const horizon = new Date(now);
  horizon.setDate(horizon.getDate() + PACKING_BADGE_WINDOW_DAYS);
  const lastDay = toISODate(horizon);
  let remaining = 0;
  for (const trip of trips) {
    if (trip.endDate < today || trip.startDate > lastDay) continue;
    const progress = getPackingProgress(buildPackingList(trip, outfitsById, itemsById));
    remaining += progress.total - progress.packed;
  }
  return remaining;
}
