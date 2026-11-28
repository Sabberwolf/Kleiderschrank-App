import type { WearLogEntry } from '../types';

export type Season = 'fruehling' | 'sommer' | 'herbst' | 'winter';
export type StatsPeriod = Season | 'ganzesJahr';

export function getSeason(dateISO: string): Season {
  const month = Number(dateISO.split('-')[1]);
  if (month >= 3 && month <= 5) return 'fruehling';
  if (month >= 6 && month <= 8) return 'sommer';
  if (month >= 9 && month <= 11) return 'herbst';
  return 'winter';
}

export function getYear(dateISO: string): number {
  return Number(dateISO.split('-')[0]);
}

export function filterEntriesByPeriod(
  entries: WearLogEntry[],
  period: StatsPeriod,
  year: number
): WearLogEntry[] {
  return entries.filter((entry) => {
    if (getYear(entry.date) !== year) return false;
    if (period === 'ganzesJahr') return true;
    return getSeason(entry.date) === period;
  });
}

export interface CountedId {
  id: string;
  count: number;
}

export function countByItemId(entries: WearLogEntry[]): CountedId[] {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    for (const itemId of entry.itemIds) {
      counts.set(itemId, (counts.get(itemId) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count);
}

export function countByOutfitId(entries: WearLogEntry[]): CountedId[] {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    if (!entry.outfitId) continue;
    counts.set(entry.outfitId, (counts.get(entry.outfitId) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count);
}

export function getWearCountForItem(itemId: string, entries: WearLogEntry[]): number {
  let count = 0;
  for (const entry of entries) {
    if (entry.itemIds.includes(itemId)) count += 1;
  }
  return count;
}

export function getLastWornAt(itemId: string, entries: WearLogEntry[]): number | null {
  let latest: number | null = null;
  for (const entry of entries) {
    if (!entry.itemIds.includes(itemId)) continue;
    if (latest === null || entry.createdAt > latest) latest = entry.createdAt;
  }
  return latest;
}

export interface ItemWearInfo {
  /** Wie oft das Teil insgesamt getragen wurde. */
  count: number;
  lastWornAt: number | null;
  /** Wie oft das Teil seit der letzten Wäsche (bzw. seit dem Anlegen) getragen wurde. */
  wearsSinceWash: number;
}

const NO_WEARS: ItemWearInfo = { count: 0, lastWornAt: null, wearsSinceWash: 0 };

/**
 * Wertet das Trage-Protokoll in einem Durchlauf für alle Teile aus. Deutlich schneller, als
 * das Protokoll für jede Karte in der Liste erneut zu durchsuchen.
 */
export function buildWearIndex(
  items: { id: string; createdAt: number; lastWashedAt?: number }[],
  entries: WearLogEntry[]
): Map<string, ItemWearInfo> {
  const index = new Map<string, ItemWearInfo>();
  const washedSince = new Map<string, number>();
  for (const item of items) {
    index.set(item.id, { count: 0, lastWornAt: null, wearsSinceWash: 0 });
    washedSince.set(item.id, item.lastWashedAt ?? item.createdAt);
  }
  for (const entry of entries) {
    for (const itemId of entry.itemIds) {
      const info = index.get(itemId);
      if (!info) continue;
      info.count += 1;
      if (info.lastWornAt === null || entry.createdAt > info.lastWornAt) {
        info.lastWornAt = entry.createdAt;
      }
      if (entry.createdAt > (washedSince.get(itemId) ?? 0)) {
        info.wearsSinceWash += 1;
      }
    }
  }
  return index;
}

export function getWearInfo(index: Map<string, ItemWearInfo>, itemId: string): ItemWearInfo {
  return index.get(itemId) ?? NO_WEARS;
}

/**
 * Sucht den Trage-Eintrag eines Tages für genau diese Kombination: bei Outfits über die
 * Outfit-ID, bei einzelnen Teilen über die exakt gleiche Auswahl ohne Outfit-Bezug.
 */
export function findWearEntryForDay(
  entries: WearLogEntry[],
  dateISO: string,
  itemIds: string[],
  outfitId?: string
): WearLogEntry | undefined {
  const wanted = [...itemIds].sort().join('|');
  return entries.find((entry) => {
    if (entry.date !== dateISO) return false;
    if (outfitId) return entry.outfitId === outfitId;
    return !entry.outfitId && [...entry.itemIds].sort().join('|') === wanted;
  });
}
