import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const ANDROID_CHANNEL_ID = 'reminders';

let handlerConfigured = false;
let channelReady: Promise<void> | null = null;

export function configureNotificationHandler(): void {
  if (handlerConfigured) return;
  handlerConfigured = true;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });
  } catch {
    // Auf Plattformen ohne Benachrichtigungen (z. B. Web) einfach nichts tun
  }
}

/**
 * Ab Android 13 erscheint die Berechtigungsabfrage erst, wenn ein Kanal existiert –
 * deshalb wird der Kanal vor jeder Abfrage/Planung sichergestellt.
 */
function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return Promise.resolve();
  channelReady ??= Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Erinnerungen',
    description: 'Hinweise zu Wäsche und anstehenden Reisen',
    importance: Notifications.AndroidImportance.DEFAULT,
  }).then(
    () => undefined,
    () => {
      channelReady = null;
    }
  );
  return channelReady;
}

/** Prüft die Berechtigung, ohne den System-Dialog auszulösen. */
export async function hasNotificationPermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    return current.granted;
  } catch {
    return false;
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    await ensureAndroidChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function sendImmediateNotification(title: string, body: string): Promise<void> {
  try {
    const granted = await ensureNotificationPermission();
    if (!granted) return;
    await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : null,
    });
  } catch {
    // Erinnerungen sind eine Komfortfunktion - Fehler dürfen die App nicht stören
  }
}

export async function scheduleNotificationAt(
  date: Date,
  title: string,
  body: string,
  options: { askForPermission?: boolean } = {}
): Promise<string | undefined> {
  if (date.getTime() <= Date.now()) return undefined;
  try {
    const granted =
      options.askForPermission === false
        ? await hasNotificationPermission()
        : await ensureNotificationPermission();
    if (!granted) return undefined;
    await ensureAndroidChannel();
    return await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: ANDROID_CHANNEL_ID,
      },
    });
  } catch {
    return undefined;
  }
}

export async function cancelNotification(id: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Benachrichtigung existiert nicht mehr - ignorieren
  }
}

export async function cancelAllNotifications(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // ignorieren
  }
}

/** IDs aller aktuell geplanten Benachrichtigungen, oder `null`, wenn nicht ermittelbar. */
export async function getScheduledNotificationIds(): Promise<Set<string> | null> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return new Set(scheduled.map((n) => n.identifier));
  } catch {
    return null;
  }
}
