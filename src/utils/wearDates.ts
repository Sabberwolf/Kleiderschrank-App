import { addDays, parseISODate, toISODate } from './tripUtils';

/** "Heute", "Gestern", "Vorgestern" – sonst Wochentag mit Datum ("Mo., 23.11."). */
export function formatDayLabel(dateISO: string, now: Date = new Date()): string {
  const today = toISODate(now);
  if (dateISO === today) return 'Heute';
  if (dateISO === toISODate(addDays(now, -1))) return 'Gestern';
  if (dateISO === toISODate(addDays(now, -2))) return 'Vorgestern';
  const date = parseISODate(dateISO);
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/** Die letzten Tage vor heute, jüngster zuerst – zum Nachtragen vergessener Einträge. */
export function recentPastDays(count = 7, now: Date = new Date()): string[] {
  return Array.from({ length: count }, (_, index) => toISODate(addDays(now, -(index + 1))));
}

/**
 * Zeitstempel eines Tragevorgangs. Heute zählt der Moment des Eintragens, nachgetragene Tage
 * bekommen die Tagesmitte – so landen sie für "zuletzt getragen" und "seit der Wäsche
 * getragen" am richtigen Tag statt am Tag des Nachtragens.
 */
export function getWearTimestamp(dateISO: string, now: Date = new Date()): number {
  if (dateISO === toISODate(now)) return now.getTime();
  return parseISODate(dateISO).setHours(12, 0, 0, 0);
}
