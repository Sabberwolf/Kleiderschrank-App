import * as SecureStore from 'expo-secure-store';

const REMOVE_BG_KEY = 'removebg_api_key';
const API_KEY_FORMAT = /^[A-Za-z0-9_-]{10,200}$/;

const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  // Der Key bleibt auf diesem Gerät und wandert nicht in Backups/iCloud-Schlüsselbund.
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

let cachedKey: string | null | undefined;

export function isValidRemoveBgApiKey(key: string): boolean {
  return API_KEY_FORMAT.test(key);
}

/**
 * Der remove.bg-Key wird ausschließlich im Schlüsselbund (iOS) bzw. Keystore-verschlüsselt
 * (Android) abgelegt – nie im App-Bundle und nie im unverschlüsselten App-Speicher.
 */
export async function getRemoveBgApiKey(): Promise<string | null> {
  if (cachedKey !== undefined) return cachedKey;
  try {
    const stored = await SecureStore.getItemAsync(REMOVE_BG_KEY, SECURE_OPTIONS);
    cachedKey = stored && isValidRemoveBgApiKey(stored) ? stored : null;
  } catch {
    cachedKey = null;
  }
  return cachedKey;
}

export async function setRemoveBgApiKey(key: string): Promise<void> {
  if (!isValidRemoveBgApiKey(key)) {
    throw new Error('Ungültiger API-Key');
  }
  await SecureStore.setItemAsync(REMOVE_BG_KEY, key, SECURE_OPTIONS);
  cachedKey = key;
}

export async function clearRemoveBgApiKey(): Promise<void> {
  cachedKey = null;
  try {
    await SecureStore.deleteItemAsync(REMOVE_BG_KEY, SECURE_OPTIONS);
  } catch {
    // Kein Eintrag vorhanden oder SecureStore nicht verfügbar - nichts zu löschen
  }
}

/** Zeigt nur die letzten Zeichen, damit der Key nie vollständig auf dem Bildschirm steht. */
export function maskApiKey(key: string): string {
  return `••••••••${key.slice(-4)}`;
}
