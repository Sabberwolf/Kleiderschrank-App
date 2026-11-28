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

export function getPackReminderDate(startDate: string): Date {
  const start = new Date(`${startDate}T00:00:00`);
  const reminder = new Date(start);
  reminder.setDate(reminder.getDate() - 1);
  reminder.setHours(18, 0, 0, 0);
  return reminder;
}
