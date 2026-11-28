import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  clearStoredCloset,
  flushWrites,
  loadCloset,
  saveItems,
  setWriteErrorListener,
  STORAGE_KEYS,
} from '../storage/closetStorage';
import {
  deleteImage,
  deleteOrphanedImages,
  resolveImageUri,
  toImageRef,
} from '../storage/imageStorage';
import { sanitizeItems } from '../storage/sanitize';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: {} }));

jest.mock('../services/settings', () => ({
  getRemoveBgApiKey: jest.fn().mockResolvedValue(null),
}));

const mockDeleted: string[] = [];
let mockFilesInDir: string[] = [];

jest.mock('expo-file-system', () => {
  const join = (parts: (string | { uri: string })[]) =>
    parts.map((part) => (typeof part === 'string' ? part : part.uri)).join('/');
  class File {
    uri: string;
    name: string;
    exists = true;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = join(parts);
      this.name = this.uri.split('/').pop() ?? '';
    }
    delete() {
      mockDeleted.push(this.uri);
    }
  }
  class Directory {
    uri: string;
    exists = true;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = join(parts);
    }
    create() {}
    list() {
      return mockFilesInDir.map((name) => new File(this, name));
    }
  }
  return { File, Directory, Paths: { document: { uri: 'file:///container-NEU/Documents' } } };
});

const NEW_DIR = 'file:///container-NEU/Documents/clothing-images';

beforeEach(async () => {
  await AsyncStorage.clear();
  mockDeleted.length = 0;
  mockFilesInDir = [];
});

describe('Bild-Verweise', () => {
  it('speichert nur den Dateinamen und löst ihn gegen den aktuellen Container auf', () => {
    const legacy = 'file:///container-ALT/Documents/clothing-images/170-abc.jpg';
    expect(toImageRef(legacy)).toBe('170-abc.jpg');
    expect(resolveImageUri('170-abc.jpg')).toBe(`${NEW_DIR}/170-abc.jpg`);
    // Alte absolute Pfade heilen sich selbst, wenn sich der App-Container geändert hat.
    expect(resolveImageUri(legacy)).toBe(`${NEW_DIR}/170-abc.jpg`);
  });

  it('lässt fremde URIs unangetastet', () => {
    expect(toImageRef('https://example.com/a.jpg')).toBe('https://example.com/a.jpg');
    expect(resolveImageUri('content://media/1')).toBe('content://media/1');
  });

  it('löscht niemals Dateien außerhalb des Bilderordners', () => {
    deleteImage('file:///container-NEU/Documents/RCTAsyncLocalStorage/manifest.json');
    deleteImage('file:///x/clothing-images/../../geheim.txt');
    deleteImage('../geheim.txt');
    deleteImage('');
    expect(mockDeleted).toEqual([]);

    deleteImage('file:///container-ALT/Documents/clothing-images/170-abc.jpg');
    expect(mockDeleted).toEqual([`${NEW_DIR}/170-abc.jpg`]);
  });

  it('räumt nur Fotos ohne zugehörigen Eintrag auf', () => {
    mockFilesInDir = ['behalten.jpg', 'verwaist.png'];
    expect(deleteOrphanedImages([`${NEW_DIR}/behalten.jpg`])).toBe(1);
    expect(mockDeleted).toEqual([`${NEW_DIR}/verwaist.png`]);
  });
});

describe('loadCloset', () => {
  it('startet leer, wenn noch nichts gespeichert ist', async () => {
    const data = await loadCloset();
    expect(data).toMatchObject({
      items: [],
      outfits: [],
      trips: [],
      wearLog: [],
      wishlist: [],
      homeCity: '',
      hadCorruptData: false,
    });
  });

  it('lädt alte Daten mit absoluten Pfaden und repariert Verweise', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEYS.items,
      JSON.stringify([
        { id: 'a', imageUri: 'file:///container-ALT/Documents/clothing-images/a.jpg', category: 'hose' },
      ])
    );
    await AsyncStorage.setItem(
      STORAGE_KEYS.outfits,
      JSON.stringify([{ id: 'o', itemIds: ['a', 'geloescht'] }])
    );
    await AsyncStorage.setItem(STORAGE_KEYS.homeCity, '  Köln\n');

    const data = await loadCloset();
    expect(data.items[0].imageUri).toBe(`${NEW_DIR}/a.jpg`);
    expect(data.outfits[0].itemIds).toEqual(['a']);
    expect(data.homeCity).toBe('Köln');
    expect(data.hadCorruptData).toBe(false);
  });

  it('zieht den früheren globalen Koffer auf die Packliste der nächsten Reise um', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEYS.items,
      JSON.stringify([
        { id: 'a', category: 'hose', packedForTrip: true },
        { id: 'b', category: 'hose' },
      ])
    );
    await AsyncStorage.setItem(
      STORAGE_KEYS.trips,
      JSON.stringify([
        { id: 'alt', name: 'Alt', startDate: '2020-01-01', endDate: '2020-01-05' },
        { id: 'neu', name: 'Neu', startDate: '2999-01-01', endDate: '2999-01-05' },
      ])
    );
    const data = await loadCloset();
    expect(data.wasMigrated).toBe(true);
    const upcoming = data.trips.find((t) => t.id === 'neu');
    expect(upcoming?.packItemIds).toEqual(['a']);
    expect(upcoming?.packedItemIds).toEqual(['a']);
    expect(data.trips.find((t) => t.id === 'alt')?.packedItemIds).toEqual([]);
    expect(data.items[0]).not.toHaveProperty('packedForTrip');
  });

  it('legt für den früheren Koffer eine Reise an, wenn es noch keine gibt', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEYS.items,
      JSON.stringify([{ id: 'a', category: 'hose', packedForTrip: true }])
    );
    const data = await loadCloset();
    expect(data.wasMigrated).toBe(true);
    expect(data.trips).toHaveLength(1);
    expect(data.trips[0]).toMatchObject({
      name: 'Mein Koffer',
      packItemIds: ['a'],
      packedItemIds: ['a'],
    });
  });

  it('meldet keine Umstellung, wenn nichts umzustellen ist', async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.items, JSON.stringify([{ id: 'a', category: 'hose' }]));
    expect((await loadCloset()).wasMigrated).toBe(false);
  });

  it('sichert unlesbare Daten, statt sie zu verwerfen oder abzustürzen', async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.items, '{kaputt');
    await AsyncStorage.setItem(STORAGE_KEYS.outfits, JSON.stringify([{ id: 'o', itemIds: ['a'] }]));

    const data = await loadCloset();
    expect(data.hadCorruptData).toBe(true);
    expect(data.items).toEqual([]);
    // Outfits bleiben erhalten, obwohl ihre Teile gerade nicht geladen werden konnten.
    expect(data.outfits).toHaveLength(1);
    expect(await AsyncStorage.getItem(`${STORAGE_KEYS.items}_corrupt_backup`)).toBe('{kaputt');
  });

  it('reicht Lesefehler weiter, damit nichts überschrieben wird', async () => {
    (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('Speicher gesperrt'));
    await expect(loadCloset()).rejects.toThrow('Speicher gesperrt');
  });
});

describe('Speichern', () => {
  const [item] = sanitizeItems([{ id: 'a', imageUri: `${NEW_DIR}/a.jpg`, category: 'hose' }]);

  it('schreibt Dateinamen statt absoluter Pfade und in der richtigen Reihenfolge', async () => {
    saveItems([item]);
    saveItems([{ ...item, name: 'neuer Stand' }]);
    await flushWrites();
    const stored = JSON.parse((await AsyncStorage.getItem(STORAGE_KEYS.items)) as string);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ imageUri: 'a.jpg', name: 'neuer Stand' });
  });

  it('lädt nie einen Stand, der älter ist als bereits angestoßene Speichervorgänge', async () => {
    saveItems([{ ...item, name: 'gerade geändert' }]);
    // Kein flushWrites(): loadCloset muss selbst auf die Warteschlange warten.
    const data = await loadCloset();
    expect(data.items[0].name).toBe('gerade geändert');
  });

  it('meldet Schreibfehler und arbeitet danach weiter', async () => {
    const onError = jest.fn();
    setWriteErrorListener(onError);
    (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(new Error('Speicher voll'));
    saveItems([item]);
    saveItems([{ ...item, name: 'zweiter Versuch' }]);
    await flushWrites();
    setWriteErrorListener(null);
    expect(onError).toHaveBeenCalledTimes(1);
    const stored = JSON.parse((await AsyncStorage.getItem(STORAGE_KEYS.items)) as string);
    expect(stored[0].name).toBe('zweiter Versuch');
  });

  it('löscht beim Zurücksetzen alle Schlüssel', async () => {
    saveItems([item]);
    await AsyncStorage.setItem(`${STORAGE_KEYS.items}_corrupt_backup`, 'x');
    await clearStoredCloset();
    expect(await AsyncStorage.getAllKeys()).toEqual([]);
  });
});
