import type { PickedImage } from './imagePicker';

let pending: PickedImage[] = [];

/**
 * Übergibt gerade ausgewählte Fotos an den nächsten Screen. Die Fotoauswahl wird bewusst
 * VOR dem Öffnen der Schnell-Erfassung gezeigt: Zwei Systemfenster gleichzeitig zu öffnen
 * (Modal und Fotoauswahl) schlägt unter iOS fehl.
 */
export function setPendingPhotos(photos: PickedImage[]): void {
  pending = photos;
}

export function takePendingPhotos(): PickedImage[] {
  const photos = pending;
  pending = [];
  return photos;
}
