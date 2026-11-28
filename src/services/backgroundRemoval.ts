import type { File } from 'expo-file-system';

const API_KEY = process.env.EXPO_PUBLIC_REMOVEBG_API_KEY;

export function isBackgroundRemovalConfigured(): boolean {
  return Boolean(API_KEY);
}

export async function removeBackgroundToFile(
  sourceUri: string,
  destination: File
): Promise<void> {
  const formData = new FormData();
  formData.append('image_file', {
    uri: sourceUri,
    name: 'photo.jpg',
    type: 'image/jpeg',
  } as unknown as Blob);
  formData.append('size', 'auto');

  const response = await fetch('https://api.remove.bg/v1.0/removebg', {
    method: 'POST',
    headers: { 'X-Api-Key': API_KEY as string },
    body: formData,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`remove.bg Fehler ${response.status}: ${message}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  destination.create();
  destination.write(new Uint8Array(arrayBuffer));
}
