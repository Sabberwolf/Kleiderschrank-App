import AsyncStorage from '@react-native-async-storage/async-storage';

export interface NotificationPrefs {
  /** Erinnerung am Vorabend einer Reise ans Packen. */
  tripReminders: boolean;
  /** Hinweis, sobald der Wäschekorb voll wird. */
  laundryFull: boolean;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  tripReminders: true,
  laundryFull: true,
};

const STORAGE_KEY = '@lara_closet_notification_prefs';

export async function loadNotificationPrefs(): Promise<NotificationPrefs> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_NOTIFICATION_PREFS;
    const stored = parsed as Record<string, unknown>;
    return {
      tripReminders: stored.tripReminders !== false,
      laundryFull: stored.laundryFull !== false,
    };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export async function saveNotificationPrefs(prefs: NotificationPrefs): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Die Einstellung gilt dann nur bis zum nächsten App-Start.
  }
}

export async function resetNotificationPrefs(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignorieren
  }
}
