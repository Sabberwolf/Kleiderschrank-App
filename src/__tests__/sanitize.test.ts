import {
  repairReferences,
  sanitizeItems,
  sanitizeOutfits,
  sanitizeTrips,
  sanitizeWearLog,
  sanitizeWishlist,
} from '../storage/sanitize';

describe('sanitizeItems', () => {
  it('übernimmt gültige Einträge unverändert', () => {
    const [item] = sanitizeItems([
      {
        id: 'a',
        name: 'Jeans',
        imageUri: 'foto.jpg',
        category: 'hose',
        subcategory: 'jeans',
        colorIds: ['blue'],
        styles: ['schlicht'],
        size: 'M',
        inLaundry: true,
        packedForTrip: false,
        lastWashedAt: 5,
        createdAt: 1,
      },
    ]);
    expect(item).toEqual({
      id: 'a',
      name: 'Jeans',
      imageUri: 'foto.jpg',
      category: 'hose',
      subcategory: 'jeans',
      colorIds: ['blue'],
      styles: ['schlicht'],
      size: 'M',
      inLaundry: true,
      packedForTrip: false,
      lastWashedAt: 5,
      createdAt: 1,
    });
  });

  it('repariert unvollständige und manipulierte Einträge statt abzustürzen', () => {
    const items = sanitizeItems([
      null,
      'kaputt',
      { name: 'ohne id' },
      { id: 'a' },
      { id: 'a', name: 'Duplikat' },
      {
        id: 'b',
        name: 'x'.repeat(500),
        category: 'raumschiff',
        subcategory: 'jeans',
        colorIds: ['blue', 'blue', 'neonkariert', 7],
        styles: 'schick',
        inLaundry: 'ja',
        createdAt: Number.NaN,
        imageUri: { evil: true },
      },
    ]);
    expect(items.map((it) => it.id)).toEqual(['a', 'b']);
    expect(items[0]).toMatchObject({ category: 'oberteil', colorIds: [], styles: [], name: '' });
    expect(items[1].name).toHaveLength(60);
    expect(items[1]).toMatchObject({
      category: 'oberteil',
      subcategory: undefined,
      colorIds: ['blue'],
      styles: [],
      inLaundry: false,
      createdAt: 0,
      imageUri: '',
    });
  });

  it('verkraftet Nicht-Arrays', () => {
    expect(sanitizeItems(undefined)).toEqual([]);
    expect(sanitizeItems({ id: 'a' })).toEqual([]);
  });
});

describe('weitere Sanitizer', () => {
  it('verwirft Outfits ohne Teile', () => {
    expect(sanitizeOutfits([{ id: 'o1', itemIds: [] }, { id: 'o2', itemIds: ['a', 'a', 3] }])).toEqual([
      { id: 'o2', name: undefined, itemIds: ['a'], isFavorite: false, createdAt: 0 },
    ]);
  });

  it('korrigiert Reisedaten', () => {
    const trips = sanitizeTrips([
      { id: 't1', name: '', startDate: '2026-05-10', endDate: '2026-05-01', outfitIds: null },
      { id: 't2', name: 'Kaputt', startDate: 'morgen' },
    ]);
    expect(trips).toHaveLength(1);
    expect(trips[0]).toMatchObject({
      name: 'Reise',
      startDate: '2026-05-10',
      endDate: '2026-05-10',
      outfitIds: [],
    });
  });

  it('prüft Trage-Einträge', () => {
    expect(
      sanitizeWearLog([
        { id: 'w1', date: '2026-01-01', itemIds: ['a'], createdAt: 3 },
        { id: 'w2', date: 'gestern', itemIds: ['a'] },
        { id: 'w3', date: '2026-01-01', itemIds: [] },
      ])
    ).toEqual([{ id: 'w1', date: '2026-01-01', itemIds: ['a'], outfitId: undefined, createdAt: 3 }]);
  });

  it('entschärft Wunschlisten-Einträge', () => {
    const [wish] = sanitizeWishlist([
      { id: 'w', name: 'Jacke', imageUri: 'a.jpg', price: -3, link: 'javascript:alert(1)', category: 'x' },
    ]);
    expect(wish.price).toBeUndefined();
    expect(wish.link).toBeUndefined();
    expect(wish.category).toBeUndefined();
    const [ok] = sanitizeWishlist([{ id: 'w', name: 'Jacke', price: 49.9, link: 'zara.com/x' }]);
    expect(ok).toMatchObject({ price: 49.9, link: 'https://zara.com/x' });
  });
});

describe('repairReferences', () => {
  const base = {
    items: sanitizeItems([{ id: 'a' }, { id: 'b' }]),
    wishlist: [],
  };

  it('entfernt Verweise auf gelöschte Einträge kaskadierend', () => {
    const result = repairReferences({
      ...base,
      outfits: sanitizeOutfits([
        { id: 'o1', itemIds: ['a', 'weg'] },
        { id: 'o2', itemIds: ['weg'] },
      ]),
      trips: sanitizeTrips([{ id: 't', name: 'T', startDate: '2026-01-01', outfitIds: ['o1', 'o2'] }]),
      wearLog: sanitizeWearLog([
        { id: 'w1', date: '2026-01-01', itemIds: ['a', 'weg'], outfitId: 'o2' },
        { id: 'w2', date: '2026-01-01', itemIds: ['weg'] },
      ]),
    });
    expect(result.outfits).toEqual([expect.objectContaining({ id: 'o1', itemIds: ['a'] })]);
    expect(result.trips[0].outfitIds).toEqual(['o1']);
    expect(result.wearLog).toEqual([
      expect.objectContaining({ id: 'w1', itemIds: ['a'], outfitId: undefined }),
    ]);
  });

  it('lässt intakte Listen unangetastet (gleiche Instanz)', () => {
    const data = {
      ...base,
      outfits: sanitizeOutfits([{ id: 'o1', itemIds: ['a'] }]),
      trips: sanitizeTrips([{ id: 't', name: 'T', startDate: '2026-01-01', outfitIds: ['o1'] }]),
      wearLog: sanitizeWearLog([{ id: 'w1', date: '2026-01-01', itemIds: ['b'], outfitId: 'o1' }]),
    };
    const result = repairReferences(data);
    expect(result.outfits).toBe(data.outfits);
    expect(result.trips).toBe(data.trips);
    expect(result.wearLog).toBe(data.wearLog);
  });
});
