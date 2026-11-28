import { Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [3, 4],
  quality: 0.8,
  // Keine Metadaten (z. B. Aufnahmeort) anfordern - die App braucht sie nicht.
  exif: false,
};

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

async function pickFromCamera(): Promise<string | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    explainMissingCameraPermission(permission.canAskAgain);
    return null;
  }
  const result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);
  return result.canceled ? null : (result.assets[0]?.uri ?? null);
}

async function pickFromLibrary(): Promise<string | null> {
  // Die System-Fotoauswahl braucht keine Berechtigung: Die App sieht nur das gewählte Foto,
  // nicht die gesamte Mediathek.
  const result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
  return result.canceled ? null : (result.assets[0]?.uri ?? null);
}

/**
 * Fragt nach der Fotoquelle und liefert die URI des gewählten Fotos – oder `null`, wenn
 * abgebrochen wurde bzw. kein Foto zustande kam.
 */
export function promptForImage(title = 'Foto hinzufügen'): Promise<string | null> {
  return new Promise((resolve) => {
    const run = (pick: () => Promise<string | null>) => () => {
      pick()
        .then(resolve)
        .catch(() => {
          Alert.alert('Fehler', 'Das Foto konnte nicht geladen werden.');
          resolve(null);
        });
    };
    Alert.alert(
      title,
      'Woher soll das Foto kommen?',
      [
        { text: 'Kamera', onPress: run(pickFromCamera) },
        { text: 'Fotobibliothek', onPress: run(pickFromLibrary) },
        { text: 'Abbrechen', style: 'cancel', onPress: () => resolve(null) },
      ],
      { cancelable: true, onDismiss: () => resolve(null) }
    );
  });
}
