import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { strFromU8, strToU8, Unzip, UnzipInflate, Zip, ZipDeflate } from 'fflate';
import { imageFileFor, replaceAllImagesWith, toImageRef } from '../storage/imageStorage';
import {
  repairReferences,
  sanitizeItems,
  sanitizeOutfits,
  sanitizeTrips,
  sanitizeWearLog,
  sanitizeWishlist,
  type ClosetData,
} from '../storage/sanitize';
import { createId } from '../utils/id';
import { toISODate } from '../utils/tripUtils';
import { cleanText, LIMITS } from '../utils/validation';

/**
 * Backup-Format: eine ZIP-Datei mit `backup.json` (alle Daten, Fotos als Dateinamen) und den
 * Fotos unter `images/`. Der remove.bg-Key gehört bewusst NICHT dazu.
 *
 * Schreiben und Lesen laufen stückweise direkt über die Datei – so bleibt der Speicherbedarf
 * auch bei vielen Fotos klein.
 */

const FORMAT = 'smardrobes-backup';
const VERSION = 1;
const JSON_ENTRY = 'backup.json';
const IMAGE_PREFIX = 'images/';

// Grenzen für das Einlesen – eine Backup-Datei kommt von außen und wird nicht blind vertraut.
const READ_CHUNK_BYTES = 256 * 1024;
const MAX_JSON_BYTES = 40 * 1024 * 1024;
const MAX_IMAGE_BYTES = 40 * 1024 * 1024;
const MAX_IMAGES = 5000;
const SAFE_IMAGE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.(jpg|jpeg|png|webp|heic)$/i;

export interface BackupContent extends ClosetData {
  homeCity: string;
}

export interface BackupSummary {
  exportedAt: string | null;
  items: number;
  outfits: number;
  trips: number;
  wishlist: number;
  wearLog: number;
  photos: number;
  /** Fotos, auf die Einträge verweisen, die aber nicht (mehr) als Datei vorliegen. */
  missingPhotos: number;
}

export class BackupError extends Error {}

type Progress = (done: number, total: number) => void;

function summarize(content: BackupContent, photos: number, missingPhotos: number, exportedAt: string | null): BackupSummary {
  return {
    exportedAt,
    items: content.items.length,
    outfits: content.outfits.length,
    trips: content.trips.length,
    wishlist: content.wishlist.length,
    wearLog: content.wearLog.length,
    photos,
    missingPhotos,
  };
}

/** Schreibt ein Backup in den Cache und liefert die Datei zum Teilen. */
export async function createBackupFile(
  content: BackupContent,
  onProgress?: Progress
): Promise<{ file: File; summary: BackupSummary }> {
  const target = new File(Paths.cache, `smardrobes-backup-${toISODate(new Date())}.zip`);
  target.create({ overwrite: true });
  const handle = target.open(FileMode.WriteOnly);
  let zipError: unknown;

  const zip = new Zip((error, chunk) => {
    if (error) {
      zipError = error;
      return;
    }
    if (chunk.length > 0) handle.writeBytesSync(chunk);
  });

  try {
    // Fotos nur als Dateiname sichern; Erinnerungs-IDs gelten nur auf diesem Gerät.
    const portable = {
      format: FORMAT,
      version: VERSION,
      exportedAt: new Date().toISOString(),
      data: {
        items: content.items.map((it) => ({ ...it, imageUri: toImageRef(it.imageUri) })),
        outfits: content.outfits,
        trips: content.trips.map(({ packReminderNotificationId: _ignored, ...trip }) => trip),
        wearLog: content.wearLog,
        wishlist: content.wishlist.map((it) => ({ ...it, imageUri: toImageRef(it.imageUri) })),
        homeCity: content.homeCity,
      },
    };
    const jsonEntry = new ZipDeflate(JSON_ENTRY, { level: 6 });
    zip.add(jsonEntry);
    jsonEntry.push(strToU8(JSON.stringify(portable)), true);

    const imageRefs = [
      ...new Set([...content.items, ...content.wishlist].map((it) => it.imageUri)),
    ];
    let photos = 0;
    let missingPhotos = 0;
    for (let index = 0; index < imageRefs.length; index++) {
      onProgress?.(index, imageRefs.length);
      const source = imageFileFor(imageRefs[index]);
      if (!source || !source.exists) {
        missingPhotos += 1;
        continue;
      }
      const bytes = await source.bytes();
      // Stufe 0: Fotos sind bereits komprimiert - erneutes Packen kostet nur Zeit.
      const entry = new ZipDeflate(`${IMAGE_PREFIX}${source.name}`, { level: 0 });
      zip.add(entry);
      entry.push(bytes, true);
      photos += 1;
      if (zipError) throw zipError;
    }
    onProgress?.(imageRefs.length, imageRefs.length);
    zip.end();
    if (zipError) throw zipError;
    return { file: target, summary: summarize(content, photos, missingPhotos, portable.exportedAt) };
  } catch (error) {
    try {
      target.delete();
    } catch {
      // ignorieren
    }
    throw error instanceof BackupError
      ? error
      : new BackupError('Das Backup konnte nicht erstellt werden.');
  } finally {
    handle.close();
  }
}

export interface PreparedRestore {
  content: BackupContent;
  summary: BackupSummary;
  /** Verzeichnis mit den entpackten Fotos; wird von `applyRestore`/`discardRestore` aufgeräumt. */
  staging: Directory;
}

/**
 * Liest und prüft eine Backup-Datei, ohne bestehende Daten anzutasten. Die Fotos werden in
 * ein Zwischenverzeichnis entpackt; erst `applyRestore` ersetzt den aktuellen Bestand.
 */
export async function prepareRestore(file: File): Promise<PreparedRestore> {
  const staging = new Directory(Paths.cache, `restore-${createId()}`);
  staging.create({ intermediates: true });

  const jsonChunks: Uint8Array[] = [];
  let jsonBytes = 0;
  let sawJson = false;
  const extracted = new Set<string>();
  let failure: BackupError | null = null;
  const fail = (message: string) => {
    failure ??= new BackupError(message);
  };

  const unzip = new Unzip();
  unzip.register(UnzipInflate);
  unzip.onfile = (entry) => {
    if (failure) return;
    if (entry.name === JSON_ENTRY) {
      sawJson = true;
      entry.ondata = (error, chunk) => {
        if (error) return fail('Die Backup-Datei ist beschädigt.');
        jsonBytes += chunk.length;
        if (jsonBytes > MAX_JSON_BYTES) return fail('Die Backup-Datei ist zu groß.');
        jsonChunks.push(chunk);
      };
      entry.start();
      return;
    }
    // Nur flache, unverdächtige Dateinamen unter images/ annehmen - damit kann ein
    // präpariertes Archiv keine Dateien außerhalb des Zwischenverzeichnisses schreiben.
    const name = entry.name.startsWith(IMAGE_PREFIX) ? entry.name.slice(IMAGE_PREFIX.length) : '';
    if (!SAFE_IMAGE_NAME.test(name) || extracted.has(name)) return;
    if (extracted.size >= MAX_IMAGES) return fail('Die Backup-Datei enthält zu viele Fotos.');
    extracted.add(name);

    const destination = new File(staging, name);
    destination.create({ overwrite: true });
    const handle = destination.open(FileMode.WriteOnly);
    let written = 0;
    entry.ondata = (error, chunk, final) => {
      try {
        if (error) {
          fail('Die Backup-Datei ist beschädigt.');
        } else if (!failure) {
          written += chunk.length;
          if (written > MAX_IMAGE_BYTES) {
            fail('Die Backup-Datei enthält ein zu großes Foto.');
          } else if (chunk.length > 0) {
            handle.writeBytesSync(chunk);
          }
        }
      } finally {
        if (final || error || failure) {
          try {
            handle.close();
          } catch {
            // bereits geschlossen
          }
        }
      }
    };
    entry.start();
  };

  try {
    const input = file.open(FileMode.ReadOnly);
    try {
      // Manche Quellen (z. B. Dateien aus einer Cloud-App) nennen ihre Größe nicht. Dann wird
      // gelesen, bis nichts mehr kommt.
      const size = input.size && input.size > 0 ? input.size : null;
      let read = 0;
      let chunkCount = 0;
      while (!failure && (size === null || read < size)) {
        let chunk: Uint8Array;
        try {
          chunk = input.readBytesSync(
            size === null ? READ_CHUNK_BYTES : Math.min(READ_CHUNK_BYTES, size - read)
          );
        } catch (error) {
          // Ohne bekannte Größe ist ein Lesefehler nach dem ersten Block das Dateiende.
          if (size === null && read > 0) break;
          throw error;
        }
        if (chunk.length === 0) break;
        read += chunk.length;
        unzip.push(chunk, false);
        chunkCount += 1;
        if (chunkCount % 16 === 0) {
          // Zwischendurch Luft holen, damit die Oberfläche bei großen Backups reagiert.
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }
      if (read === 0) throw new BackupError('Die Datei ist leer oder nicht lesbar.');
      if (!failure) unzip.push(new Uint8Array(0), true);
    } finally {
      input.close();
    }
    if (failure) throw failure;
    if (!sawJson) throw new BackupError('Das ist keine Smardrobes-Backup-Datei.');

    const content = parseBackupJson(jsonChunks, jsonBytes);
    const referenced = [...content.items, ...content.wishlist].map((it) => it.imageUri);
    const missingPhotos = referenced.filter((name) => !extracted.has(name)).length;
    const summary = summarize(
      content,
      referenced.length - missingPhotos,
      missingPhotos,
      content.exportedAt
    );
    return { content, summary, staging };
  } catch (error) {
    discardRestore({ staging });
    if (error instanceof BackupError) throw error;
    throw new BackupError('Die Backup-Datei konnte nicht gelesen werden.');
  }
}

function parseBackupJson(chunks: Uint8Array[], totalBytes: number): BackupContent & { exportedAt: string | null } {
  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(strFromU8(bytes));
  } catch {
    throw new BackupError('Die Backup-Datei ist beschädigt.');
  }
  const root = parsed as { format?: unknown; version?: unknown; exportedAt?: unknown; data?: unknown };
  if (typeof root !== 'object' || root === null || root.format !== FORMAT) {
    throw new BackupError('Das ist keine Smardrobes-Backup-Datei.');
  }
  if (typeof root.version !== 'number' || root.version > VERSION) {
    throw new BackupError(
      'Dieses Backup stammt aus einer neueren App-Version. Bitte aktualisiere die App.'
    );
  }
  const data = (typeof root.data === 'object' && root.data !== null ? root.data : {}) as Record<
    string,
    unknown
  >;
  // Dieselbe Prüfung wie beim normalen Laden: Jeder Eintrag wird validiert und bereinigt.
  const repaired = repairReferences({
    items: sanitizeItems(data.items).map(withSafeImageName),
    outfits: sanitizeOutfits(data.outfits),
    trips: sanitizeTrips(data.trips).map((trip) => ({
      ...trip,
      packReminderNotificationId: undefined,
    })),
    wearLog: sanitizeWearLog(data.wearLog),
    wishlist: sanitizeWishlist(data.wishlist).map(withSafeImageName),
  });
  const exportedAt =
    typeof root.exportedAt === 'string' && !Number.isNaN(Date.parse(root.exportedAt))
      ? root.exportedAt
      : null;
  return { ...repaired, homeCity: cleanText(data.homeCity, LIMITS.city), exportedAt };
}

/** Verweise auf Fotos dürfen nur schlichte Dateinamen sein – alles andere wird geleert. */
function withSafeImageName<T extends { imageUri: string }>(entry: T): T {
  const name = toImageRef(entry.imageUri);
  return { ...entry, imageUri: SAFE_IMAGE_NAME.test(name) ? name : '' };
}

/**
 * Ersetzt die Fotos auf dem Gerät durch die aus dem Backup und liefert die Daten mit den
 * dann gültigen Foto-Pfaden. Die eigentlichen Daten übernimmt danach der Aufrufer.
 */
export function applyRestore(prepared: PreparedRestore): BackupContent {
  const resolve = replaceAllImagesWith(prepared.staging);
  discardRestore(prepared);
  return {
    ...prepared.content,
    items: prepared.content.items.map((it) => ({ ...it, imageUri: resolve(it.imageUri) })),
    wishlist: prepared.content.wishlist.map((it) => ({ ...it, imageUri: resolve(it.imageUri) })),
  };
}

export function discardRestore(prepared: Pick<PreparedRestore, 'staging'>): void {
  try {
    if (prepared.staging.exists) prepared.staging.delete();
  } catch {
    // Der Cache wird vom System ohnehin aufgeräumt
  }
}
