import { generateOutfitSuggestions, outfitSignature } from '../utils/outfitGenerator';
import { getWashUrgencyForWears } from '../utils/washUrgency';
import { getWearTimestamp } from '../utils/wearDates';
import { buildWearIndex, findWearEntryForDay, getWearInfo } from '../utils/wearStats';
import type { ClothingCategory, ClothingItem, WearLogEntry } from '../types';

function item(id: string, category: ClothingCategory, extra: Partial<ClothingItem> = {}): ClothingItem {
  return {
    id,
    name: id,
    imageUri: '',
    category,
    colorIds: [],
    styles: [],
    inLaundry: false,
    createdAt: 0,
    ...extra,
  };
}

function entry(id: string, itemIds: string[], createdAt: number, outfitId?: string): WearLogEntry {
  return { id, date: '2026-06-15', itemIds, outfitId, createdAt };
}

describe('buildWearIndex', () => {
  it('zählt Tragevorgänge gesamt und seit der letzten Wäsche', () => {
    const items = [item('a', 'oberteil', { lastWashedAt: 15 }), item('b', 'hose')];
    const index = buildWearIndex(items, [
      entry('1', ['a', 'b'], 10),
      entry('2', ['a'], 20),
      entry('3', ['geloescht'], 30),
    ]);
    expect(getWearInfo(index, 'a')).toEqual({ count: 2, lastWornAt: 20, wearsSinceWash: 1 });
    expect(getWearInfo(index, 'b')).toEqual({ count: 1, lastWornAt: 10, wearsSinceWash: 1 });
    expect(getWearInfo(index, 'unbekannt')).toEqual({ count: 0, lastWornAt: null, wearsSinceWash: 0 });
  });

  it('leitet daraus die Wasch-Ampel ab', () => {
    expect(getWashUrgencyForWears('oberteil', 0)).toBe('green');
    expect(getWashUrgencyForWears('oberteil', 1)).toBe('yellow');
    expect(getWashUrgencyForWears('oberteil', 2)).toBe('red');
    expect(getWashUrgencyForWears('hose', 2)).toBe('green');
    expect(getWashUrgencyForWears('schuhe', 50)).toBeNull();
  });

  it('lässt Pullover und Jeans länger "frisch" als den Rest ihrer Kategorie', () => {
    expect(getWashUrgencyForWears('oberteil', 2, 't-shirt')).toBe('red');
    expect(getWashUrgencyForWears('oberteil', 2, 'pullover')).toBe('green');
    expect(getWashUrgencyForWears('oberteil', 3, 'hoodie')).toBe('yellow');
    expect(getWashUrgencyForWears('hose', 4, 'jeans')).toBe('green');
    expect(getWashUrgencyForWears('hose', 4, 'stoffhose')).toBe('yellow');
    expect(getWashUrgencyForWears('hose', 8, 'jeans')).toBe('red');
  });
});

describe('getWearTimestamp', () => {
  const now = new Date(2026, 10, 28, 9, 30);

  it('nimmt für heute den Moment des Eintragens', () => {
    expect(getWearTimestamp('2026-11-28', now)).toBe(now.getTime());
  });

  it('legt nachgetragene Tage auf die Tagesmitte des Tragetags', () => {
    expect(getWearTimestamp('2026-11-20', now)).toBe(new Date(2026, 10, 20, 12, 0).getTime());
  });

  it('zählt Nachgetragenes nur dann als "seit der Wäsche", wenn es danach lag', () => {
    const washedAt = new Date(2026, 10, 25, 18, 0).getTime();
    const items = [item('a', 'oberteil', { lastWashedAt: washedAt })];
    const worn = (id: string, date: string): WearLogEntry => ({
      id,
      date,
      itemIds: ['a'],
      createdAt: getWearTimestamp(date, now),
    });

    // Beide Einträge entstehen erst am 28.11. - entscheidend ist der Tragetag.
    const index = buildWearIndex(items, [worn('vorher', '2026-11-20'), worn('nachher', '2026-11-27')]);

    expect(getWearInfo(index, 'a')).toEqual({
      count: 2,
      lastWornAt: new Date(2026, 10, 27, 12, 0).getTime(),
      wearsSinceWash: 1,
    });
  });
});

describe('findWearEntryForDay', () => {
  const entries = [entry('1', ['a', 'b'], 1, 'outfit'), entry('2', ['a'], 2)];

  it('findet Outfit-Einträge über die Outfit-ID', () => {
    expect(findWearEntryForDay(entries, '2026-06-15', ['x'], 'outfit')?.id).toBe('1');
    expect(findWearEntryForDay(entries, '2026-06-16', ['x'], 'outfit')).toBeUndefined();
  });

  it('findet Einzelteile nur bei exakt gleicher Auswahl ohne Outfit', () => {
    expect(findWearEntryForDay(entries, '2026-06-15', ['a'])?.id).toBe('2');
    expect(findWearEntryForDay(entries, '2026-06-15', ['b'])).toBeUndefined();
    expect(findWearEntryForDay(entries, '2026-06-15', ['a', 'b'])).toBeUndefined();
  });
});

describe('generateOutfitSuggestions', () => {
  it('liefert nichts ohne kombinierbare Basis', () => {
    expect(generateOutfitSuggestions([item('s', 'schuhe'), item('j', 'jacke')])).toEqual([]);
    expect(generateOutfitSuggestions([item('t', 'oberteil')])).toEqual([]);
  });

  it('kombiniert Oberteil mit Unterteil und respektiert die Obergrenze', () => {
    const items = [
      item('t1', 'oberteil'),
      item('t2', 'oberteil'),
      item('h1', 'hose'),
      item('r1', 'rock'),
      item('k1', 'kleid'),
    ];
    const all = generateOutfitSuggestions(items, 20);
    expect(all).toHaveLength(5);
    expect(new Set(all.map((s) => s.key)).size).toBe(5);
    expect(generateOutfitSuggestions(items, 2)).toHaveLength(2);
  });

  it('meidet Stil-Konflikte und zu viele Farben', () => {
    const clash = [
      item('t', 'oberteil', { styles: ['sportlich'] }),
      item('h', 'hose', { styles: ['elegant'] }),
    ];
    expect(generateOutfitSuggestions(clash)).toEqual([]);
    const colorful = [
      item('t', 'oberteil', { colorIds: ['red', 'green'] }),
      item('h', 'hose', { colorIds: ['purple'] }),
    ];
    expect(generateOutfitSuggestions(colorful)).toEqual([]);
  });

  it('berücksichtigt das Wetter', () => {
    const items = [
      item('top', 'oberteil', { subcategory: 'top' }),
      item('pulli', 'oberteil', { subcategory: 'pullover' }),
      item('jeans', 'hose', { subcategory: 'jeans' }),
      item('sandalen', 'schuhe', { subcategory: 'sandalen' }),
      item('mantel', 'jacke', { subcategory: 'mantel' }),
    ];
    for (let run = 0; run < 20; run++) {
      const cold = generateOutfitSuggestions(items, 10, { maxTemp: 3, weatherCode: 71 });
      expect(cold).toHaveLength(1);
      expect(cold[0].items.map((i) => i.id)).toEqual(['pulli', 'jeans', 'mantel']);

      const hot = generateOutfitSuggestions(items, 10, { maxTemp: 30, weatherCode: 0 });
      expect(hot).toHaveLength(1);
      expect(hot[0].items.map((i) => i.id)).toEqual(['top', 'jeans', 'sandalen']);
    }
  });

  it('erzeugt reihenfolge-unabhängige Signaturen', () => {
    expect(outfitSignature(['b', 'a'])).toBe(outfitSignature(['a', 'b']));
  });
});
