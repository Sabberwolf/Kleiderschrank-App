import { getForecastWindow } from '../services/weather';
import {
  daysBetween,
  describeTripTiming,
  findOverlappingTrips,
  getPackReminderDate,
  getTripDayCount,
  getTripStatus,
  parseISODate,
  sortTripsForDisplay,
  toISODate,
} from '../utils/tripUtils';
import type { Trip } from '../types';

const now = new Date(2026, 5, 15, 14, 30);

function trip(id: string, startDate: string, endDate: string): Trip {
  return {
    id,
    name: id,
    destination: '',
    startDate,
    endDate,
    outfitIds: [],
    packItemIds: [],
    packedItemIds: [],
    createdAt: 0,
  };
}

describe('Datumsrechnung', () => {
  it('rechnet in lokalen Kalendertagen, auch über die Zeitumstellung', () => {
    expect(toISODate(parseISODate('2026-03-29'))).toBe('2026-03-29');
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
    expect(daysBetween('2026-06-15', '2026-06-10')).toBe(-5);
    expect(getTripDayCount({ startDate: '2026-06-15', endDate: '2026-06-15' })).toBe(1);
    expect(getTripDayCount({ startDate: '2026-06-15', endDate: '2026-06-21' })).toBe(7);
  });

  it('legt die Pack-Erinnerung auf 18 Uhr am Vortag', () => {
    const reminder = getPackReminderDate('2026-07-01');
    expect(toISODate(reminder)).toBe('2026-06-30');
    expect(reminder.getHours()).toBe(18);
  });
});

describe('Reisestatus', () => {
  it('erkennt anstehende, laufende und vergangene Reisen', () => {
    expect(getTripStatus(trip('a', '2026-06-16', '2026-06-20'), now)).toBe('upcoming');
    expect(getTripStatus(trip('a', '2026-06-10', '2026-06-15'), now)).toBe('active');
    expect(getTripStatus(trip('a', '2026-06-01', '2026-06-14'), now)).toBe('past');
    expect(describeTripTiming(trip('a', '2026-06-16', '2026-06-20'), now)).toBe('morgen');
    expect(describeTripTiming(trip('a', '2026-06-25', '2026-06-27'), now)).toBe('in 10 Tagen');
  });

  it('sortiert anstehende vor vergangenen Reisen', () => {
    const sorted = sortTripsForDisplay(
      [
        trip('alt', '2026-01-01', '2026-01-05'),
        trip('spaeter', '2026-08-01', '2026-08-05'),
        trip('juengst', '2026-05-01', '2026-05-05'),
        trip('bald', '2026-06-20', '2026-06-22'),
      ],
      now
    );
    expect(sorted.map((t) => t.id)).toEqual(['bald', 'spaeter', 'juengst', 'alt']);
  });

  it('findet Überschneidungen und ignoriert die Reise selbst', () => {
    const trips = [trip('a', '2026-06-10', '2026-06-15'), trip('b', '2026-06-15', '2026-06-18')];
    expect(findOverlappingTrips(trips, '2026-06-15', '2026-06-16', 'b').map((t) => t.id)).toEqual(['a']);
    expect(findOverlappingTrips(trips, '2026-06-19', '2026-06-20')).toEqual([]);
  });
});

describe('getForecastWindow', () => {
  it('beschneidet den Zeitraum auf die verfügbare Vorhersage', () => {
    expect(getForecastWindow('2026-06-10', '2026-06-18', now)).toEqual({
      start: '2026-06-15',
      end: '2026-06-18',
    });
    expect(getForecastWindow('2026-06-28', '2026-07-10', now)).toEqual({
      start: '2026-06-28',
      end: '2026-06-30',
    });
  });

  it('liefert null außerhalb des Vorhersagebereichs', () => {
    expect(getForecastWindow('2026-06-01', '2026-06-14', now)).toBeNull();
    expect(getForecastWindow('2026-07-01', '2026-07-10', now)).toBeNull();
  });
});
