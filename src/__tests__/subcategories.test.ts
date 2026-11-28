import {
  getSubcategoriesInUse,
  getSubcategoryLabel,
  isCustomSubcategory,
  toSubcategoryId,
} from '../data/subcategories';
import { sanitizeItems } from '../storage/sanitize';
import { formatDayLabel, recentPastDays } from '../utils/wearDates';

describe('eigene Arten', () => {
  it('macht aus freier Eingabe eine Art-ID', () => {
    expect(toSubcategoryId('oberteil', '  Sport-Top  ')).toBe('custom:Sport-Top');
    expect(toSubcategoryId('oberteil', 'Sport   Top\n')).toBe('custom:Sport Top');
    expect(toSubcategoryId('oberteil', '   ')).toBeUndefined();
    expect(toSubcategoryId('oberteil', 'x'.repeat(100))).toBe(`custom:${'x'.repeat(24)}`);
  });

  it('verwendet vorhandene Arten wieder, statt Dubletten anzulegen', () => {
    expect(toSubcategoryId('oberteil', 'hoodie')).toBe('hoodie');
    expect(toSubcategoryId('hose', 'JEANS')).toBe('jeans');
    // "Hoodie" gibt es nur bei Oberteilen - bei Hosen wäre es eine eigene Art.
    expect(toSubcategoryId('hose', 'Hoodie')).toBe('custom:Hoodie');
  });

  it('zeigt eigene Arten an, solange ein Teil der Kategorie sie trägt', () => {
    const items = sanitizeItems([
      { id: 'a', category: 'oberteil', subcategory: 'custom:Sport-Top' },
      { id: 'b', category: 'oberteil', subcategory: 'custom:Body' },
      { id: 'c', category: 'hose', subcategory: 'custom:Radlerhose' },
      { id: 'd', category: 'oberteil', subcategory: 'gibts-nicht' },
    ]);
    expect(items.map((it) => it.subcategory)).toEqual([
      'custom:Sport-Top',
      'custom:Body',
      'custom:Radlerhose',
      undefined,
    ]);
    const labels = getSubcategoriesInUse('oberteil', items).map((s) => s.label);
    expect(labels.slice(0, 2)).toEqual(['T-Shirt', 'Top']);
    expect(labels.slice(-2)).toEqual(['Body', 'Sport-Top']);
    expect(labels).not.toContain('Radlerhose');
    expect(
      getSubcategoriesInUse('oberteil', items, 'custom:Neu').map((s) => s.label)
    ).toContain('Neu');
  });

  it('liefert Beschriftungen für eigene und vorgegebene Arten', () => {
    expect(getSubcategoryLabel('oberteil', 'custom:Sport-Top')).toBe('Sport-Top');
    expect(getSubcategoryLabel('oberteil', 'hoodie')).toBe('Hoodie');
    expect(getSubcategoryLabel('unterwaesche', 'socken')).toBe('Socken');
    expect(getSubcategoryLabel('oberteil', undefined)).toBeUndefined();
    expect(isCustomSubcategory('custom:')).toBe(false);
    expect(isCustomSubcategory(`custom:${'x'.repeat(25)}`)).toBe(false);
  });
});

describe('Tage nachtragen', () => {
  const now = new Date(2026, 10, 28, 9, 0);

  it('benennt die letzten Tage verständlich', () => {
    expect(formatDayLabel('2026-11-28', now)).toBe('Heute');
    expect(formatDayLabel('2026-11-27', now)).toBe('Gestern');
    expect(formatDayLabel('2026-11-26', now)).toBe('Vorgestern');
    expect(formatDayLabel('2026-11-23', now)).toMatch(/23\.11\./);
    expect(formatDayLabel('2025-12-31', now)).toMatch(/2025/);
  });

  it('listet die Tage vor heute, jüngster zuerst – auch über den Monatswechsel', () => {
    expect(recentPastDays(3, now)).toEqual(['2026-11-27', '2026-11-26', '2026-11-25']);
    expect(recentPastDays(2, new Date(2026, 11, 1))).toEqual(['2026-11-30', '2026-11-29']);
  });
});
