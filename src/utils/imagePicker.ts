import { Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { showActionSheet } from '../ui/ActionSheet';

/** Ein ausgewähltes Foto samt Abmessungen (soweit bekannt). */
export interface PickedImage {
  uri: string;
  width?: number;
  height?: number;
}

/** Obergrenze für die Mehrfachauswahl – hält Wartezeit und Speicherbedarf überschaubar. */
export const MAX_BULK_PHOTOS = 20;

const BASE_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.9,
  // Keine Metadaten (z. B. Aufnahmeort) anfordern - die App braucht sie nicht.
  exif: false,
};

const SINGLE_OPTIONS: ImagePicker.ImagePickerOptions = {
  ...BASE_OPTIONS,
  allowsEditing: true,
  aspect: [3, 4],
};

function toPickedImage(asset: ImagePicker.ImagePickerAsset): PickedImage {
  return { uri: asset.uri, width: asset.width, height: asset.height };
}

function explainMissingCameraPermission(canAskAgain: boolean): void {
  Alert.alert(
    'Kamera-Zugriff nötig',
    canAskAgain
      ? 'Ohne Zugriff auf die Kamera kann kein Foto aufgenommen werden.'
      : 'Der Kamera-Zugriff ist für Smardrobes deaktiviert. Du kannst ihn in den Einstellungen wieder erlauben.',
    canAskAgain
      ? [{ text: 'OK' }]
      : [
          { text: 'Abbrechen', style: 'cancel' },
          { text: 'Einstellungen öffnen', onPress: () => Linking.openSettings().catch(() => {}) },
        ]
  );
}

async function pickFromCamera(): Promise<PickedImage | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    explainMissingCameraPermission(permission.canAskAgain);
    return null;
  }
  const result = await ImagePicker.launchCameraAsync(SINGLE_OPTIONS);
  return result.canceled || !result.assets[0] ? null : toPickedImage(result.assets[0]);
}

async function pickFromLibrary(): Promise<PickedImage | null> {
  // Die System-Fotoauswahl braucht keine Berechtigung: Die App sieht nur das gewählte Foto,
  // nicht die gesamte Mediathek.
  const result = await ImagePicker.launchImageLibraryAsync(SINGLE_OPTIONS);
  return result.canceled || !result.assets[0] ? null : toPickedImage(result.assets[0]);
}

/**
 * Öffnet die Fotoauswahl für mehrere Fotos auf einmal. Zuschneiden ist dabei nicht möglich
 * (die Systemauswahl bietet es bei Mehrfachauswahl nicht an).
 */
export async function pickMultipleFromLibrary(): Promise<PickedImage[]> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      ...BASE_OPTIONS,
      allowsMultipleSelection: true,
      selectionLimit: MAX_BULK_PHOTOS,
      orderedSelection: true,
    });
    if (result.canceled) return [];
    return result.assets.slice(0, MAX_BULK_PHOTOS).map(toPickedImage);
  } catch {
    Alert.alert('Fehler', 'Die Fotos konnten nicht geladen werden.');
    return [];
  }
}

/**
 * Fragt nach der Fotoquelle und liefert das gewählte Foto – oder `null`, wenn abgebrochen
 * wurde bzw. kein Foto zustande kam.
 */
export function promptForImage(title = 'Foto hinzufügen'): Promise<PickedImage | null> {
  return new Promise((resolve) => {
    const run = (pick: () => Promise<PickedImage | null>) => () => {
      pick()
        .then(resolve)
        .catch(() => {
          Alert.alert('Fehler', 'Das Foto konnte nicht geladen werden.');
          resolve(null);
        });
    };
    showActionSheet({
      title,
      options: [
        { label: 'Foto aufnehmen', icon: 'camera', onPress: run(pickFromCamera) },
        { label: 'Aus Fotobibliothek wählen', icon: 'images', onPress: run(pickFromLibrary) },
      ],
      onCancel: () => resolve(null),
    });
  });
}
