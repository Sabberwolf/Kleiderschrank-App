import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppearancePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = '@lara_closet_appearance';

function isPreference(value: unknown): value is AppearancePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

function apply(preference: AppearancePreference): void {
  try {
    // 'unspecified' gibt die Kontrolle an die Systemeinstellung zurück.
    Appearance.setColorScheme(preference === 'system' ? 'unspecified' : preference);
  } catch {
    // Auf Plattformen ohne diese Möglichkeit (z. B. Web) gilt immer die Systemeinstellung.
  }
}

/** Liest die gespeicherte Darstellung und wendet sie an. Beim App-Start aufrufen. */
export async function loadAppearancePreference(): Promise<AppearancePreference> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    const preference = isPreference(stored) ? stored : 'system';
    apply(preference);
    return preference;
  } catch {
    return 'system';
  }
}

export async function setAppearancePreference(preference: AppearancePreference): Promise<void> {
  apply(preference);
  try {
    await AsyncStorage.setItem(STORAGE_KEY, preference);
  } catch {
    // Die Einstellung gilt dann nur bis zum nächsten App-Start.
  }
}

export async function resetAppearancePreference(): Promise<void> {
  apply('system');
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignorieren
  }
}
