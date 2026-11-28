import type { File } from 'expo-file-system';

const ENDPOINT = 'https://api.remove.bg/v1.0/removebg';
const REQUEST_TIMEOUT_MS = 30_000;
const MAX_RESULT_BYTES = 25 * 1024 * 1024;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];

/**
 * Lädt das Foto zu remove.bg hoch und schreibt das freigestellte PNG nach `destination`.
 * Die Antwort wird geprüft (Größe, PNG-Signatur), bevor sie auf dem Gerät gespeichert wird.
 */
export async function removeBackgroundToFile(
  sourceUri: string,
  destination: File,
  apiKey: string
): Promise<void> {
  const formData = new FormData();
  formData.append('image_file', {
    uri: sourceUri,
    name: 'photo.jpg',
    type: 'image/jpeg',
  } as unknown as Blob);
  formData.append('size', 'auto');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let bytes: Uint8Array;
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'X-Api-Key': apiKey },
      body: formData,
      signal: controller.signal,
    });
    if (!response.ok) {
      // Bewusst ohne Antworttext: Fehlermeldungen sollen keine Server-Details ins Log tragen.
      throw new Error(`remove.bg antwortete mit Status ${response.status}`);
    }
    bytes = new Uint8Array(await response.arrayBuffer());
  } finally {
    clearTimeout(timeout);
  }

  if (bytes.length < PNG_SIGNATURE.length || bytes.length > MAX_RESULT_BYTES) {
    throw new Error('remove.bg lieferte eine Antwort mit unerwarteter Größe');
  }
  if (!PNG_SIGNATURE.every((byte, index) => bytes[index] === byte)) {
    throw new Error('remove.bg lieferte kein PNG-Bild');
  }

  destination.create({ overwrite: true });
  destination.writeSync(bytes);
}
