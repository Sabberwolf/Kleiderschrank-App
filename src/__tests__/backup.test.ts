import { strToU8, Zip, ZipDeflate } from 'fflate';
import {
  applyRestore,
  BackupError,
  createBackupFile,
  discardRestore,
  prepareRestore,
  type BackupContent,
} from '../services/backup';
import { fitWithin } from '../storage/imageStorage';
import { sanitizeItems, sanitizeOutfits, sanitizeTrips, sanitizeWishlist } from '../storage/sanitize';

jest.mock('../services/settings', () => ({
  getRemoveBgApiKey: jest.fn().mockResolvedValue(null),
}));
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: {} }));

// Sehr einfaches Dateisystem im Arbeitsspeicher: URI -> Bytes.
const mockDisk = new Map<string, Uint8Array>();

jest.mock('expo-file-system', () => {
  const join = (parts: (string | { uri: string })[]) =>
    parts.map((part) => (typeof part === 'string' ? part : part.uri)).join('/');
  class File {
    uri: string;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = join(parts);
    }
    get name() {
      return this.uri.split('/').pop() ?? '';
    }
    get exists() {
      return mockDisk.has(this.uri);
    }
    create() {
      mockDisk.set(this.uri, new Uint8Array(0));
    }
    delete() {
      mockDisk.delete(this.uri);
    }
    async bytes() {
      return mockDisk.get(this.uri) as Uint8Array;
    }
    moveSync(destination: { uri: string }) {
      mockDisk.set(destination.uri, mockDisk.get(this.uri) as Uint8Array);
      mockDisk.delete(this.uri);
    }
    open() {
      const uri = this.uri;
      let offset = 0;
      return {
        get size() {
          return (mockDisk.get(uri) as Uint8Array).length;
        },
        readBytesSync(length: number) {
          const data = mockDisk.get(uri) as Uint8Array;
          const chunk = data.slice(offset, offset + length);
          offset += chunk.length;
          return chunk;
        },
        writeBytesSync(bytes: Uint8Array) {
          const current = mockDisk.get(uri) as Uint8Array;
          const next = new Uint8Array(current.length + bytes.length);
          next.set(current);
          next.set(bytes, current.length);
          mockDisk.set(uri, next);
        },
        close() {},
      };
    }
  }
  class Directory {
    uri: string;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = join(parts);
    }
    get exists() {
      return [...mockDisk.keys()].some((key) => key.startsWith(`${this.uri}/`)) || mockDirs.has(this.uri);
    }
    create() {
      mockDirs.add(this.uri);
    }
    list() {
      return [...mockDisk.keys()]
        .filter((key) => key.startsWith(`${this.uri}/`) && !key.slice(this.uri.length + 1).includes('/'))
        .map((key) => new File(key));
    }
    delete() {
      mockDirs.delete(this.uri);
      for (const key of [...mockDisk.keys()]) {
        if (key.startsWith(`${this.uri}/`)) mockDisk.delete(key);
      }
    }
  }
  const mockDirs = new Set<string>();
  return {
    File,
    Directory,
    FileMode: { ReadOnly: 'r', WriteOnly: 'w' },
    Paths: { cache: { uri: 'file:///cache' }, document: { uri: 'file:///docs' } },
  };
});

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { File } = require('expo-file-system') as typeof import('expo-file-system');

const IMAGES = 'file:///docs/clothing-images';
const photoA = new Uint8Array(70_000).map((_, i) => (i * 7) % 251);
const photoB = new Uint8Array(500).map((_, i) => (i * 3) % 199);

function sampleContent(): BackupContent {
  return {
    items: sanitizeItems([
      { id: 'a', name: 'Jeans', imageUri: `${IMAGES}/a.jpg`, category: 'hose', subcategory: 'custom:Schlaghose' },
      { id: 'b', name: 'Shirt', imageUri: `${IMAGES}/fehlt.jpg`, category: 'oberteil' },
    ]),
    outfits: sanitizeOutfits([{ id: 'o', name: 'Alltag', itemIds: ['a', 'b'] }]),
    trips: sanitizeTrips([
      {
        id: 't',
        name: 'Rom',
        startDate: '2026-12-02',
        endDate: '2026-12-06',
        outfitIds: ['o'],
        packItemIds: ['a'],
        packedItemIds: ['a'],
        packReminderNotificationId: 'geraete-spezifisch',
      },
    ]),
    wearLog: [],
    wishlist: sanitizeWishlist([{ id: 'w', name: 'Jacke', imageUri: `${IMAGES}/b.png`, price: 49.9 }]),
    homeCity: 'Köln',
  };
}

function buildZip(entries: Record<string, Uint8Array>): Uint8Array {
  const chunks: Uint8Array[] = [];
  const zip = new Zip((error, chunk) => {
    if (error) throw error;
    chunks.push(chunk);
  });
  for (const [name, data] of Object.entries(entries)) {
    const entry = new ZipDeflate(name, { level: 0 });
    zip.add(entry);
    entry.push(data, true);
  }
  zip.end();
  const out = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function fileWith(bytes: Uint8Array) {
  mockDisk.set('file:///picked/backup.zip', bytes);
  return new File('file:///picked/backup.zip');
}

beforeEach(() => {
  mockDisk.clear();
  mockDisk.set(`${IMAGES}/a.jpg`, photoA);
  mockDisk.set(`${IMAGES}/b.png`, photoB);
});

describe('Backup erstellen und wiederherstellen', () => {
  it('sichert Daten und Fotos und stellt sie vollständig wieder her', async () => {
    const original = sampleContent();
    const progress: number[] = [];
    const { file, summary } = await createBackupFile(original, (done) => progress.push(done));
    expect(summary).toMatchObject({ items: 2, outfits: 1, trips: 1, wishlist: 1, photos: 2, missingPhotos: 1 });
    expect(progress[progress.length - 1]).toBe(3);

    // "Neues Gerät": alte Fotos sind weg, eines liegt als Altlast herum.
    mockDisk.delete(`${IMAGES}/a.jpg`);
    mockDisk.delete(`${IMAGES}/b.png`);
    mockDisk.set(`${IMAGES}/altlast.jpg`, new Uint8Array([1]));

    const prepared = await prepareRestore(file);
    expect(prepared.summary).toMatchObject({ items: 2, photos: 2, missingPhotos: 1 });
    // Noch nichts angefasst:
    expect(mockDisk.has(`${IMAGES}/altlast.jpg`)).toBe(true);

    const restored = applyRestore(prepared);
    expect(mockDisk.has(`${IMAGES}/altlast.jpg`)).toBe(false);
    expect(mockDisk.get(`${IMAGES}/a.jpg`)).toEqual(photoA);
    expect(mockDisk.get(`${IMAGES}/b.png`)).toEqual(photoB);
    expect(restored.items.map((it) => it.imageUri)).toEqual([`${IMAGES}/a.jpg`, `${IMAGES}/fehlt.jpg`]);
    expect(restored.items[0]).toMatchObject({ name: 'Jeans', subcategory: 'custom:Schlaghose' });
    expect(restored.outfits).toEqual(original.outfits);
    expect(restored.wishlist[0]).toMatchObject({ name: 'Jacke', price: 49.9, imageUri: `${IMAGES}/b.png` });
    expect(restored.homeCity).toBe('Köln');
    // Erinnerungs-IDs gelten nur auf dem alten Gerät.
    expect(restored.trips[0].packReminderNotificationId).toBeUndefined();
    expect(restored.trips[0]).toMatchObject({ packItemIds: ['a'], packedItemIds: ['a'] });
    // Das Zwischenverzeichnis ist aufgeräumt.
    expect([...mockDisk.keys()].filter((key) => key.includes('/restore-'))).toEqual([]);
  });

  it('liest auch Dateien, die ihre Größe nicht nennen', async () => {
    const { file } = await createBackupFile(sampleContent());
    const openWithSize = file.open.bind(file);
    Object.assign(file, {
      open: () => {
        const handle = openWithSize();
        return {
          readBytesSync: (length: number) => handle.readBytesSync(length),
          close: () => handle.close(),
          size: null,
        };
      },
    });
    const prepared = await prepareRestore(file);
    expect(prepared.summary).toMatchObject({ items: 2, photos: 2 });
    discardRestore(prepared);
  });

  it('räumt beim Abbrechen auf, ohne den Bestand anzufassen', async () => {
    const { file } = await createBackupFile(sampleContent());
    const prepared = await prepareRestore(file);
    discardRestore(prepared);
    expect([...mockDisk.keys()].filter((key) => key.includes('/restore-'))).toEqual([]);
    expect(mockDisk.get(`${IMAGES}/a.jpg`)).toEqual(photoA);
  });
});

describe('Backup-Dateien von außen', () => {
  const validJson = (data: unknown) =>
    strToU8(JSON.stringify({ format: 'smardrobes-backup', version: 1, exportedAt: '2026-11-28T10:00:00Z', data }));

  it('schreibt nichts außerhalb des Zwischenverzeichnisses und bereinigt Verweise', async () => {
    const file = fileWith(
      buildZip({
        'backup.json': validJson({
          items: [
            { id: 'a', imageUri: '../../RCTAsyncLocalStorage/manifest.json', category: 'hose' },
            { id: 'b', imageUri: 'ok.jpg', category: 'raumschiff', name: 'x'.repeat(500) },
          ],
          outfits: [{ id: 'o', itemIds: ['a', 'geloescht'] }],
          wishlist: [{ id: 'w', name: 'W', imageUri: 'file:///etc/passwd', link: 'javascript:alert(1)' }],
        }),
        'images/ok.jpg': photoB,
        'images/../../boese.jpg': photoB,
        'images/unterordner/tief.jpg': photoB,
        'images/skript.sh': photoB,
        '../ausserhalb.jpg': photoB,
        'readme.txt': photoB,
      })
    );
    const before = new Set(mockDisk.keys());
    const prepared = await prepareRestore(file);

    const written = [...mockDisk.keys()].filter((key) => !before.has(key));
    expect(written).toHaveLength(1);
    expect(written[0]).toMatch(/^file:\/\/\/cache\/restore-[^/]+\/ok\.jpg$/);

    expect(prepared.content.items[0].imageUri).toBe('');
    expect(prepared.content.items[1]).toMatchObject({ imageUri: 'ok.jpg', category: 'oberteil' });
    expect(prepared.content.items[1].name).toHaveLength(60);
    expect(prepared.content.outfits[0].itemIds).toEqual(['a']);
    expect(prepared.content.wishlist[0]).toMatchObject({ imageUri: '', link: undefined });
    discardRestore(prepared);
  });

  it('lehnt fremde, beschädigte und zu neue Dateien verständlich ab', async () => {
    await expect(prepareRestore(fileWith(strToU8('kein zip')))).rejects.toBeInstanceOf(BackupError);
    await expect(prepareRestore(fileWith(buildZip({ 'foto.jpg': photoB })))).rejects.toThrow(
      'keine Smardrobes-Backup-Datei'
    );
    await expect(
      prepareRestore(fileWith(buildZip({ 'backup.json': strToU8('{"format":"etwas anderes"}') })))
    ).rejects.toThrow('keine Smardrobes-Backup-Datei');
    await expect(
      prepareRestore(
        fileWith(buildZip({ 'backup.json': strToU8('{"format":"smardrobes-backup","version":99}') }))
      )
    ).rejects.toThrow('neueren App-Version');
    await expect(prepareRestore(fileWith(buildZip({ 'backup.json': strToU8('{kaputt') })))).rejects.toThrow(
      'beschädigt'
    );
    // Nach jedem Fehlversuch ist das Zwischenverzeichnis wieder weg.
    expect([...mockDisk.keys()].filter((key) => key.includes('/restore-'))).toEqual([]);
  });
});

describe('fitWithin', () => {
  it('verkleinert nur, was zu groß ist, und behält das Seitenverhältnis', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(1600, 1200)).toBeNull();
    expect(fitWithin(800, 600)).toBeNull();
    expect(fitWithin(0, 0)).toBeNull();
    expect(fitWithin(10000, 10)).toEqual({ width: 1600, height: 2 });
  });
});
