import { Directory, File, Paths } from 'expo-file-system';
import {
  isBackgroundRemovalConfigured,
  removeBackgroundToFile,
} from '../services/backgroundRemoval';

const CLOTHING_IMAGES_DIR = new Directory(Paths.document, 'clothing-images');

function ensureDirExists() {
  if (!CLOTHING_IMAGES_DIR.exists) {
    CLOTHING_IMAGES_DIR.create({ intermediates: true });
  }
}

function newImageFile(extension: string): File {
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
  return new File(CLOTHING_IMAGES_DIR, filename);
}

export async function saveImagePermanently(sourceUri: string): Promise<string> {
  ensureDirExists();

  if (isBackgroundRemovalConfigured()) {
    try {
      const cutoutFile = newImageFile('png');
      await removeBackgroundToFile(sourceUri, cutoutFile);
      return cutoutFile.uri;
    } catch (error) {
      console.warn('Hintergrund-Entfernung fehlgeschlagen, speichere Originalfoto:', error);
    }
  }

  const sourceFile = new File(sourceUri);
  const destinationFile = newImageFile('jpg');
  await sourceFile.copy(destinationFile);
  return destinationFile.uri;
}

export async function copyImagePermanently(sourceUri: string): Promise<string> {
  ensureDirExists();
  const sourceFile = new File(sourceUri);
  const destinationFile = newImageFile('jpg');
  await sourceFile.copy(destinationFile);
  return destinationFile.uri;
}

export function deleteImage(uri: string): void {
  try {
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Datei existiert nicht mehr oder konnte nicht gelöscht werden - ignorieren
  }
}
