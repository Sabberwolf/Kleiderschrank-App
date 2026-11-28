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
