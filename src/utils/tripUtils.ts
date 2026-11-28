import type { Trip } from '../types';

export function dateRangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  return startA <= endB && startB <= endA;
}

export function findOverlappingTrips(
  trips: Trip[],
  startDate: string,
  endDate: string,
  excludeTripId?: string
): Trip[] {
  return trips.filter(
    (trip) =>
      trip.id !== excludeTripId && dateRangesOverlap(startDate, endDate, trip.startDate, trip.endDate)
  );
}

export function formatDateRange(startDate: string, endDate: string): string {
  const format = (d: string) => {
    const [year, month, day] = d.split('-');
    return `${day}.${month}.${year}`;
  };
  return startDate === endDate
    ? format(startDate)
    : `${format(startDate)} – ${format(endDate)}`;
}

export function formatDateRangeShort(startDate: string, endDate: string): string {
  const format = (d: string) => {
    const [, month, day] = d.split('-');
    return `${day}.${month}.`;
  };
  return startDate === endDate
    ? format(startDate)
    : `${format(startDate)} – ${format(endDate)}`;
}

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Liest ein ISO-Datum (JJJJ-MM-TT) als lokale Mitternacht – ohne Zeitzonen-Verschiebung. */
export function parseISODate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** Anzahl Kalendertage von `fromISO` bis `toISO` (negativ, wenn `toISO` früher liegt). */
export function daysBetween(fromISO: string, toISO: string): number {
  const from = parseISODate(fromISO);
  const to = parseISODate(toISO);
  // Über UTC rechnen, damit Sommer-/Winterzeit-Umstellungen keinen Tag verschlucken.
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((utcTo - utcFrom) / 86_400_000);
}

export function getTripDayCount(trip: Pick<Trip, 'startDate' | 'endDate'>): number {
  return Math.max(daysBetween(trip.startDate, trip.endDate) + 1, 1);
}

export type TripStatus = 'upcoming' | 'active' | 'past';

export function getTripStatus(
  trip: Pick<Trip, 'startDate' | 'endDate'>,
  now: Date = new Date()
): TripStatus {
  const today = toISODate(now);
  if (trip.endDate < today) return 'past';
  if (trip.startDate > today) return 'upcoming';
  return 'active';
}

/** Kurzer Status-Text wie "in 3 Tagen", "morgen", "läuft gerade" oder "vorbei". */
export function describeTripTiming(
  trip: Pick<Trip, 'startDate' | 'endDate'>,
  now: Date = new Date()
): string {
  const status = getTripStatus(trip, now);
  if (status === 'past') return 'vorbei';
  if (status === 'active') return 'läuft gerade';
  const days = daysBetween(toISODate(now), trip.startDate);
  if (days === 1) return 'morgen';
  return `in ${days} Tagen`;
}

/** Anstehende und laufende Reisen zuerst (nächste oben), vergangene danach (jüngste oben). */
export function sortTripsForDisplay(trips: Trip[], now: Date = new Date()): Trip[] {
  const today = toISODate(now);
  return [...trips].sort((a, b) => {
    const aPast = a.endDate < today;
    const bPast = b.endDate < today;
    if (aPast !== bPast) return aPast ? 1 : -1;
    return aPast
      ? b.startDate.localeCompare(a.startDate)
      : a.startDate.localeCompare(b.startDate);
  });
}

export function getPackReminderDate(startDate: string): Date {
  const reminder = addDays(parseISODate(startDate), -1);
  reminder.setHours(18, 0, 0, 0);
  return reminder;
}
