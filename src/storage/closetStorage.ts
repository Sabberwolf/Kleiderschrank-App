import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ClothingItem, Outfit, Trip, WearLogEntry, WishlistItem } from '../types';
import { cleanText, LIMITS } from '../utils/validation';
import { resolveImageUri, toImageRef } from './imageStorage';
import {
  repairReferences,
  sanitizeItems,
  sanitizeOutfits,
  sanitizeTrips,
  sanitizeWearLog,
  sanitizeWishlist,
  type ClosetData,
} from './sanitize';

export const STORAGE_KEYS = {
  items: '@lara_closet_items',
  outfits: '@lara_closet_outfits',
  trips: '@lara_closet_trips',
  wearLog: '@lara_closet_wear_log',
  homeCity: '@lara_closet_home_city',
  wishlist: '@lara_closet_wishlist',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

const CORRUPT_BACKUP_SUFFIX = '_corrupt_backup';

export interface LoadedCloset extends ClosetData {
  homeCity: string;
  /** `true`, wenn mindestens ein Datensatz unlesbar war und als Sicherung beiseitegelegt wurde. */
  hadCorruptData: boolean;
}

async function loadList<T>(
  key: StorageKey,
  sanitize: (raw: unknown) => T[],
  report: { corrupt: boolean }
): Promise<T[]> {
  // Lesefehler werden bewusst NICHT abgefangen: Schlägt das Lesen fehl, darf die App nicht
  // mit leeren Daten weiterarbeiten – der nächste Speichervorgang würde alles überschreiben.
  const raw = await AsyncStorage.getItem(key);
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error('Kein Array');
    return sanitize(parsed);
  } catch {
    report.corrupt = true;
    // Unlesbare Daten nicht verwerfen, sondern für eine mögliche Rettung aufbewahren.
    await AsyncStorage.setItem(`${key}${CORRUPT_BACKUP_SUFFIX}`, raw).catch(() => {});
    return [];
  }
}

export async function loadCloset(): Promise<LoadedCloset> {
  // Erst alle anstehenden Schreibvorgänge abwarten: Wird die App-Oberfläche neu aufgebaut,
  // während noch eine Änderung unterwegs ist, würde sonst ein veralteter Stand geladen –
  // und beim nächsten Speichern die Änderung überschrieben.
  await flushWrites();
  const report = { corrupt: false };
  const [items, outfits, trips, wearLog, wishlist, homeCity] = await Promise.all([
    loadList(STORAGE_KEYS.items, sanitizeItems, report),
    loadList(STORAGE_KEYS.outfits, sanitizeOutfits, report),
    loadList(STORAGE_KEYS.trips, sanitizeTrips, report),
    loadList(STORAGE_KEYS.wearLog, sanitizeWearLog, report),
    loadList(STORAGE_KEYS.wishlist, sanitizeWishlist, report),
    AsyncStorage.getItem(STORAGE_KEYS.homeCity),
  ]);

  const repaired = report.corrupt
    ? // Fehlt ein Datensatz, würden beim Reparieren fälschlich Verweise entfernt.
      { items, outfits, trips, wearLog, wishlist }
    : repairReferences({ items, outfits, trips, wearLog, wishlist });

  return {
    ...repaired,
    items: repaired.items.map(withResolvedImage),
    wishlist: repaired.wishlist.map(withResolvedImage),
    homeCity: cleanText(homeCity, LIMITS.city),
    hadCorruptData: report.corrupt,
  };
}

function withResolvedImage<T extends { imageUri: string }>(entry: T): T {
  const resolved = resolveImageUri(entry.imageUri);
  return resolved === entry.imageUri ? entry : { ...entry, imageUri: resolved };
}

function withImageRef<T extends { imageUri: string }>(entry: T): T {
  return { ...entry, imageUri: toImageRef(entry.imageUri) };
}

type ErrorListener = (error: unknown) => void;
let writeErrorListener: ErrorListener | null = null;
let writeChain: Promise<void> = Promise.resolve();

/** Wird aufgerufen, wenn ein Speichervorgang fehlschlägt (z. B. Speicher voll). */
export function setWriteErrorListener(listener: ErrorListener | null): void {
  writeErrorListener = listener;
}

/**
 * Schreibvorgänge laufen strikt nacheinander. So kann ein älterer Stand niemals einen
 * neueren überholen, und Fehler gehen nicht als "unhandled rejection" verloren.
 */
function enqueueWrite(key: StorageKey, serialize: () => string): void {
  writeChain = writeChain
    .then(() => AsyncStorage.setItem(key, serialize()))
    .catch((error) => {
      writeErrorListener?.(error);
    });
}

/** Wartet, bis alle anstehenden Schreibvorgänge abgeschlossen sind. */
export function flushWrites(): Promise<void> {
  return writeChain;
}

export function saveItems(items: ClothingItem[]): void {
  enqueueWrite(STORAGE_KEYS.items, () => JSON.stringify(items.map(withImageRef)));
}

export function saveOutfits(outfits: Outfit[]): void {
  enqueueWrite(STORAGE_KEYS.outfits, () => JSON.stringify(outfits));
}

export function saveTrips(trips: Trip[]): void {
  enqueueWrite(STORAGE_KEYS.trips, () => JSON.stringify(trips));
}

export function saveWearLog(entries: WearLogEntry[]): void {
  enqueueWrite(STORAGE_KEYS.wearLog, () => JSON.stringify(entries));
}

export function saveWishlist(items: WishlistItem[]): void {
  enqueueWrite(STORAGE_KEYS.wishlist, () => JSON.stringify(items.map(withImageRef)));
}

export function saveHomeCity(city: string): void {
  enqueueWrite(STORAGE_KEYS.homeCity, () => city);
}

/** Löscht sämtliche App-Daten inklusive eventuell angelegter Sicherungen defekter Daten. */
export async function clearStoredCloset(): Promise<void> {
  await flushWrites();
  const keys = Object.values(STORAGE_KEYS);
  await AsyncStorage.multiRemove([...keys, ...keys.map((k) => `${k}${CORRUPT_BACKUP_SUFFIX}`)]);
}
