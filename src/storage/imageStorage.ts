import { Directory, File, Paths } from 'expo-file-system';
import { removeBackgroundToFile } from '../services/backgroundRemoval';
import { getRemoveBgApiKey } from '../services/settings';
import { createId } from '../utils/id';

const IMAGES_DIR_NAME = 'clothing-images';
const SAFE_FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/;
const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'heic']);

function imagesDir(): Directory {
  return new Directory(Paths.document, IMAGES_DIR_NAME);
}

function ensureDirExists(): void {
  const dir = imagesDir();
  if (!dir.exists) {
    dir.create({ intermediates: true });
  }
}

function newImageFile(extension: string): File {
  return new File(imagesDir(), `${createId()}.${extension}`);
}

function extensionOf(uri: string): string {
  const match = /\.([A-Za-z0-9]{2,5})(?:[?#].*)?$/.exec(uri);
  const ext = match?.[1].toLowerCase();
  return ext && ALLOWED_EXTENSIONS.has(ext) ? ext : 'jpg';
}

/**
 * Liefert den Dateinamen, falls `uriOrRef` auf ein von der App verwaltetes Foto zeigt –
 * entweder als reiner Dateiname oder als (evtl. veralteter) absoluter Pfad in den Bilderordner.
 */
function managedFilename(uriOrRef: string): string | null {
  const marker = `/${IMAGES_DIR_NAME}/`;
  const markerIndex = uriOrRef.lastIndexOf(marker);
  const candidate =
    markerIndex !== -1
      ? uriOrRef.slice(markerIndex + marker.length).split(/[?#]/)[0]
      : uriOrRef;
  return SAFE_FILENAME.test(candidate) ? candidate : null;
}

/**
 * Wandelt eine Bild-URI in die Form um, die dauerhaft gespeichert wird: nur der Dateiname.
 * Absolute Pfade dürfen nicht gespeichert werden, weil sich der App-Container (v. a. unter
 * iOS) bei Updates ändern kann – die Fotos wären danach nicht mehr auffindbar.
 */
export function toImageRef(uri: string): string {
  return managedFilename(uri) ?? uri;
}

/** Gegenstück zu `toImageRef`: liefert die aktuell gültige URI zum Anzeigen. */
export function resolveImageUri(ref: string): string {
  const filename = managedFilename(ref);
  if (!filename) return ref;
  try {
    return new File(imagesDir(), filename).uri;
  } catch {
    return ref;
  }
}

async function copyIntoImagesDir(sourceUri: string): Promise<string> {
  const destination = newImageFile(extensionOf(sourceUri));
  await new File(sourceUri).copy(destination);
  return destination.uri;
}

/**
 * Speichert ein Kleidungsfoto dauerhaft. Ist ein remove.bg-Key hinterlegt, wird das Foto
 * freigestellt; schlägt das fehl, wird ohne Rückfrage das Original gespeichert.
 */
export async function saveImagePermanently(sourceUri: string): Promise<string> {
  ensureDirExists();

  const apiKey = await getRemoveBgApiKey();
  if (apiKey) {
    const cutoutFile = newImageFile('png');
    try {
      await removeBackgroundToFile(sourceUri, cutoutFile, apiKey);
      return cutoutFile.uri;
    } catch (error) {
      deleteFileQuietly(cutoutFile);
      console.warn(
        'Hintergrund-Entfernung fehlgeschlagen, speichere Originalfoto:',
        error instanceof Error ? error.message : 'unbekannter Fehler'
      );
    }
  }

  return copyIntoImagesDir(sourceUri);
}

export async function copyImagePermanently(sourceUri: string): Promise<string> {
  ensureDirExists();
  return copyIntoImagesDir(sourceUri);
}

function deleteFileQuietly(file: File): void {
  try {
    if (file.exists) file.delete();
  } catch {
    // Datei existiert nicht mehr oder konnte nicht gelöscht werden - ignorieren
  }
}

/**
 * Löscht ein von der App verwaltetes Foto. URIs außerhalb des Bilderordners werden bewusst
 * ignoriert, damit über gespeicherte Daten niemals fremde Dateien gelöscht werden können.
 */
export function deleteImage(uri: string): void {
  const filename = managedFilename(uri);
  if (!filename) return;
  try {
    deleteFileQuietly(new File(imagesDir(), filename));
  } catch {
    // ignorieren
  }
}

/** Räumt Fotos auf, auf die kein Eintrag mehr verweist (z. B. nach abgebrochenem Speichern). */
export function deleteOrphanedImages(referencedUris: string[]): number {
  let removed = 0;
  try {
    const dir = imagesDir();
    if (!dir.exists) return 0;
    const referenced = new Set(
      referencedUris.map(managedFilename).filter((name): name is string => name !== null)
    );
    for (const entry of dir.list()) {
      if (entry instanceof File && !referenced.has(entry.name)) {
        deleteFileQuietly(entry);
        removed += 1;
      }
    }
  } catch {
    // Aufräumen ist optional - Fehler dürfen den App-Start nicht stören
  }
  return removed;
}

export function deleteAllImages(): void {
  try {
    const dir = imagesDir();
    if (dir.exists) dir.delete();
  } catch {
    // ignorieren
  }
}
