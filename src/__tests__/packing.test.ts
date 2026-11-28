import {
  assignLegacyPackedItems,
  buildPackingList,
  countItemsLeftToPack,
  getPackedItemIds,
  getPackingProgress,
} from '../utils/packing';
import type { ClothingItem, Outfit, Trip } from '../types';

const now = new Date(2026, 5, 15, 12, 0);

function item(id: string): ClothingItem {
  return {
    id,
    name: id,
    imageUri: '',
    category: 'oberteil',
    colorIds: [],
    styles: [],
    inLaundry: false,
    createdAt: 0,
  };
}

function outfit(id: string, itemIds: string[], name?: string): Outfit {
  return { id, name, itemIds, isFavorite: false, createdAt: 0 };
}

function trip(id: string, startDate: string, endDate: string, extra: Partial<Trip> = {}): Trip {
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
    ...extra,
  };
}

const itemsById = new Map(['a', 'b', 'c', 'd'].map((id) => [id, item(id)]));
const outfitsById = new Map([
  ['o1', outfit('o1', ['a', 'b'], 'Stadt')],
  ['o2', outfit('o2', ['b', 'c'])],
]);

describe('buildPackingList', () => {
  const list = buildPackingList(
    trip('t', '2026-06-20', '2026-06-22', {
      outfitIds: ['o1', 'o2', 'geloescht'],
      packItemIds: ['d', 'a', 'geloescht'],
      packedItemIds: ['b', 'd'],
    }),
    outfitsById,
    itemsById
  );

  it('führt jedes Teil genau einmal, Outfit-Teile zuerst', () => {
    expect(list.map((entry) => entry.item.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('nennt die Herkunft und den Abhak-Zustand', () => {
    const byId = Object.fromEntries(list.map((entry) => [entry.item.id, entry]));
    expect(byId.a).toMatchObject({ outfitNames: ['Stadt'], manual: true, packed: false });
    expect(byId.b).toMatchObject({ outfitNames: ['Stadt', 'Outfit 2'], manual: false, packed: true });
    expect(byId.c).toMatchObject({ outfitNames: ['Outfit 2'], packed: false });
    expect(byId.d).toMatchObject({ outfitNames: [], manual: true, packed: true });
    expect(getPackingProgress(list)).toEqual({ total: 4, packed: 2 });
  });
});

describe('Koffer-Status', () => {
  const trips = [
    trip('vorbei', '2026-06-01', '2026-06-10', { packItemIds: ['a'], packedItemIds: ['a'] }),
    trip('laeuft', '2026-06-14', '2026-06-16', { packItemIds: ['d'], packedItemIds: ['d'] }),
    // 'c' ist abgehakt, steht aber nicht (mehr) auf der Liste - zählt also nicht.
    trip('bald', '2026-06-20', '2026-06-22', { outfitIds: ['o1'], packedItemIds: ['b', 'c'] }),
    trip('fern', '2026-09-01', '2026-09-05', { outfitIds: ['o2'] }),
  ];

  it('zählt nur Teile laufender und anstehender Reisen als eingepackt', () => {
    expect([...getPackedItemIds(trips, outfitsById, itemsById, now)].sort()).toEqual(['b', 'd']);
  });

  it('erinnert nur an Reisen der nächsten Tage', () => {
    // "bald": a und b stehen über das Outfit auf der Liste, nur b ist abgehakt.
    expect(countItemsLeftToPack(trips, outfitsById, itemsById, now)).toBe(1);
  });
});

describe('assignLegacyPackedItems', () => {
  it('bevorzugt die nächste laufende oder anstehende Reise', () => {
    const result = assignLegacyPackedItems(
      [trip('fern', '2026-09-01', '2026-09-05'), trip('bald', '2026-06-20', '2026-06-22')],
      ['a', 'b'],
      now
    );
    expect(result?.find((t) => t.id === 'bald')).toMatchObject({
      packItemIds: ['a', 'b'],
      packedItemIds: ['a', 'b'],
    });
    expect(result?.find((t) => t.id === 'fern')?.packItemIds).toEqual([]);
  });

  it('nimmt sonst die jüngste vergangene Reise', () => {
    const result = assignLegacyPackedItems(
      [trip('alt', '2025-01-01', '2025-01-05'), trip('juengst', '2026-05-01', '2026-05-05')],
      ['a'],
      now
    );
    expect(result?.find((t) => t.id === 'juengst')?.packedItemIds).toEqual(['a']);
  });

  it('meldet, wenn es keine Reise gibt, und lässt alles unverändert, wenn nichts zu tun ist', () => {
    expect(assignLegacyPackedItems([], ['a'], now)).toBeNull();
    const trips = [trip('t', '2026-06-20', '2026-06-22')];
    expect(assignLegacyPackedItems(trips, [], now)).toBe(trips);
  });
});
