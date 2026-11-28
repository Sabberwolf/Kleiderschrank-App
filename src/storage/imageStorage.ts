import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { removeBackgroundToFile } from '../services/backgroundRemoval';
import { getRemoveBgApiKey } from '../services/settings';
import { createId } from '../utils/id';
import type { PickedImage } from '../utils/imagePicker';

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

/** Längste Kante gespeicherter Fotos. Reicht für die Vollansicht und spart viel Speicher. */
export const MAX_IMAGE_EDGE = 1600;
const JPEG_QUALITY = 0.82;

/**
 * Berechnet die Zielgröße so, dass die längste Kante `maxEdge` nicht überschreitet.
 * Gibt `null` zurück, wenn das Bild bereits klein genug ist.
 */
export function fitWithin(
  width: number,
  height: number,
  maxEdge: number = MAX_IMAGE_EDGE
): { width: number; height: number } | null {
  const longest = Math.max(width, height);
  if (!(longest > maxEdge) || !(width > 0) || !(height > 0)) return null;
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Verkleinert ein Foto auf eine sinnvolle Größe und liefert die URI einer temporären
 * JPEG-Datei. Handy-Kameras liefern oft 12 Megapixel und mehr – unverkleinert kostet das
 * pro Teil mehrere Megabyte und macht lange Listen träge. Schlägt die Verkleinerung fehl,
 * wird einfach das Original verwendet.
 */
async function downscale(source: PickedImage): Promise<string> {
  let context: ReturnType<typeof ImageManipulator.manipulate> | undefined;
  let rendered: Awaited<ReturnType<NonNullable<typeof context>['renderAsync']>> | undefined;
  try {
    context = ImageManipulator.manipulate(source.uri);
    let width = source.width;
    let height = source.height;
    if (!width || !height) {
      // Abmessungen unbekannt: einmal rendern, um sie zu erfahren.
      const probe = await context.renderAsync();
      width = probe.width;
      height = probe.height;
      probe.release();
    }
    const target = fitWithin(width, height);
    if (target) context.resize(target);
    rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({ compress: JPEG_QUALITY, format: SaveFormat.JPEG });
    return saved.uri;
  } catch {
    return source.uri;
  } finally {
    rendered?.release();
    context?.release();
  }
}

async function storePrepared(preparedUri: string): Promise<string> {
  const destination = newImageFile(extensionOf(preparedUri));
  await new File(preparedUri).copy(destination);
  return destination.uri;
}

function discardTemporary(preparedUri: string, source: PickedImage): void {
  if (preparedUri === source.uri) return;
  try {
    deleteFileQuietly(new File(preparedUri));
  } catch {
    // Der Cache wird vom System ohnehin aufgeräumt
  }
}

/**
 * Speichert ein Kleidungsfoto dauerhaft (verkleinert). Ist ein remove.bg-Key hinterlegt, wird
 * das Foto freigestellt; schlägt das fehl, wird ohne Rückfrage das Original gespeichert.
 */
export async function saveImagePermanently(
  source: PickedImage,
  options: { removeBackground?: boolean } = {}
): Promise<string> {
  ensureDirExists();
  const preparedUri = await downscale(source);
  try {
    const apiKey = options.removeBackground === false ? null : await getRemoveBgApiKey();
    if (apiKey) {
      const cutoutFile = newImageFile('png');
      try {
        await removeBackgroundToFile(preparedUri, cutoutFile, apiKey);
        return cutoutFile.uri;
      } catch (error) {
        deleteFileQuietly(cutoutFile);
        console.warn(
          'Hintergrund-Entfernung fehlgeschlagen, speichere Originalfoto:',
          error instanceof Error ? error.message : 'unbekannter Fehler'
        );
      }
    }
    return await storePrepared(preparedUri);
  } finally {
    discardTemporary(preparedUri, source);
  }
}

/** Speichert ein Foto dauerhaft (verkleinert), ohne den Hintergrund zu entfernen. */
export async function copyImagePermanently(source: PickedImage): Promise<string> {
  return saveImagePermanently(source, { removeBackground: false });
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

/** Die Datei eines von der App verwalteten Fotos – oder `null` bei fremden URIs. */
export function imageFileFor(uriOrRef: string): File | null {
  const filename = managedFilename(uriOrRef);
  if (!filename) return null;
  try {
    return new File(imagesDir(), filename);
  } catch {
    return null;
  }
}

/**
 * Ersetzt den gesamten Fotobestand durch den Inhalt von `source` (beim Wiederherstellen eines
 * Backups). Gibt eine Funktion zurück, die einen Dateinamen in die dann gültige URI auflöst.
 */
export function replaceAllImagesWith(source: Directory): (filename: string) => string {
  deleteAllImages();
  ensureDirExists();
  const target = imagesDir();
  for (const entry of source.list()) {
    if (entry instanceof File && SAFE_FILENAME.test(entry.name)) {
      entry.moveSync(new File(target, entry.name));
    }
  }
  return (filename) => (filename ? resolveImageUri(filename) : '');
}

export function deleteAllImages(): void {
  try {
    const dir = imagesDir();
    if (dir.exists) dir.delete();
  } catch {
    // ignorieren
  }
}
