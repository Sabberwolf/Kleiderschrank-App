import { CATEGORIES } from '../data/categories';
import { COLOR_PALETTE } from '../data/colors';
import { STYLES } from '../data/styles';
import { SUBCATEGORIES } from '../data/subcategories';
import type {
  ClothingCategory,
  ClothingItem,
  ClothingStyle,
  Outfit,
  Trip,
  WearLogEntry,
  WishlistItem,
} from '../types';
import { cleanText, isISODate, LIMITS, normalizeShopUrl } from '../utils/validation';

/**
 * Gespeicherte Daten werden beim Laden nie blind übernommen: Jeder Eintrag wird geprüft und
 * in eine gültige Form gebracht. So führen beschädigte, manipulierte oder aus älteren
 * App-Versionen stammende Daten nicht zu Abstürzen.
 */

const CATEGORY_IDS = new Set<string>(CATEGORIES.map((c) => c.id));
const COLOR_IDS = new Set<string>(COLOR_PALETTE.map((c) => c.id));
const STYLE_IDS = new Set<string>(STYLES.map((s) => s.id));
const MAX_URI_LENGTH = 2048;
const MAX_ID_LENGTH = 64;
const MAX_REFERENCES = 200;

type Raw = Record<string, unknown>;

function isRecord(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asId(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_ID_LENGTH
    ? value
    : null;
}

function asTimestamp(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

function asIdList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const ids = value.map(asId).filter((id): id is string => id !== null);
  return [...new Set(ids)].slice(0, MAX_REFERENCES);
}

function asUri(value: unknown): string {
  return typeof value === 'string' && value.length <= MAX_URI_LENGTH ? value : '';
}

function asCategory(value: unknown): ClothingCategory | undefined {
  return typeof value === 'string' && CATEGORY_IDS.has(value)
    ? (value as ClothingCategory)
    : undefined;
}

function sanitizeList<T extends { id: string }>(
  raw: unknown,
  sanitizeEntry: (entry: Raw, id: string) => T | null
): T[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: T[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) continue;
    const id = asId(entry.id);
    if (!id || seen.has(id)) continue;
    const clean = sanitizeEntry(entry, id);
    if (!clean) continue;
    seen.add(id);
    result.push(clean);
  }
  return result;
}

/**
 * Frühere App-Versionen kannten nur einen einzigen, reise-unabhängigen Koffer
 * (`packedForTrip` am Kleidungsstück). Liefert die IDs der dort eingepackten Teile, damit sie
 * beim Laden auf die Packliste einer Reise umziehen können.
 */
export function readLegacyPackedItemIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const ids: string[] = [];
  for (const entry of raw) {
    if (!isRecord(entry) || entry.packedForTrip !== true) continue;
    const id = asId(entry.id);
    if (id) ids.push(id);
  }
  return ids;
}

export function sanitizeItems(raw: unknown): ClothingItem[] {
  return sanitizeList<ClothingItem>(raw, (entry, id) => {
    const category = asCategory(entry.category) ?? 'oberteil';
    const subcategory =
      typeof entry.subcategory === 'string' &&
      SUBCATEGORIES[category].some((s) => s.id === entry.subcategory)
        ? entry.subcategory
        : undefined;
    const colorIds = Array.isArray(entry.colorIds)
      ? [...new Set(entry.colorIds.filter((c): c is string => COLOR_IDS.has(c as string)))]
      : [];
    const styles = Array.isArray(entry.styles)
      ? ([...new Set(entry.styles.filter((s) => STYLE_IDS.has(s as string)))] as ClothingStyle[])
      : [];
    return {
      id,
      name: cleanText(entry.name, LIMITS.name),
      imageUri: asUri(entry.imageUri),
      category,
      subcategory,
      colorIds,
      styles,
      size: cleanText(entry.size, LIMITS.size) || undefined,
      inLaundry: entry.inLaundry === true,
      lastWashedAt: asTimestamp(entry.lastWashedAt),
      createdAt: asTimestamp(entry.createdAt) ?? 0,
    };
  });
}

export function sanitizeOutfits(raw: unknown): Outfit[] {
  return sanitizeList<Outfit>(raw, (entry, id) => {
    const itemIds = asIdList(entry.itemIds);
    if (itemIds.length === 0) return null;
    return {
      id,
      name: cleanText(entry.name, LIMITS.name) || undefined,
      itemIds,
      isFavorite: entry.isFavorite === true,
      createdAt: asTimestamp(entry.createdAt) ?? 0,
    };
  });
}

export function sanitizeTrips(raw: unknown): Trip[] {
  return sanitizeList<Trip>(raw, (entry, id) => {
    if (!isISODate(entry.startDate)) return null;
    const startDate = entry.startDate;
    const endDate =
      isISODate(entry.endDate) && entry.endDate >= startDate ? entry.endDate : startDate;
    return {
      id,
      name: cleanText(entry.name, LIMITS.name) || 'Reise',
      destination: cleanText(entry.destination, LIMITS.city),
      startDate,
      endDate,
      outfitIds: asIdList(entry.outfitIds),
      packItemIds: asIdList(entry.packItemIds),
      packedItemIds: asIdList(entry.packedItemIds),
      packReminderNotificationId:
        typeof entry.packReminderNotificationId === 'string' &&
        entry.packReminderNotificationId.length <= 128
          ? entry.packReminderNotificationId
          : undefined,
      createdAt: asTimestamp(entry.createdAt) ?? 0,
    };
  });
}

export function sanitizeWearLog(raw: unknown): WearLogEntry[] {
  return sanitizeList<WearLogEntry>(raw, (entry, id) => {
    const itemIds = asIdList(entry.itemIds);
    if (itemIds.length === 0 || !isISODate(entry.date)) return null;
    return {
      id,
      date: entry.date,
      itemIds,
      outfitId: asId(entry.outfitId) ?? undefined,
      createdAt: asTimestamp(entry.createdAt) ?? 0,
    };
  });
}

export function sanitizeWishlist(raw: unknown): WishlistItem[] {
  return sanitizeList<WishlistItem>(raw, (entry, id) => {
    const price =
      typeof entry.price === 'number' &&
      Number.isFinite(entry.price) &&
      entry.price >= 0 &&
      entry.price <= LIMITS.price
        ? entry.price
        : undefined;
    const link = typeof entry.link === 'string' ? normalizeShopUrl(entry.link) : undefined;
    return {
      id,
      name: cleanText(entry.name, LIMITS.name) || 'Wunsch',
      imageUri: asUri(entry.imageUri),
      price,
      link: link ?? undefined,
      category: asCategory(entry.category),
      notes: cleanText(entry.notes, 500) || undefined,
      createdAt: asTimestamp(entry.createdAt) ?? 0,
    };
  });
}

export interface ClosetData {
  items: ClothingItem[];
  outfits: Outfit[];
  trips: Trip[];
  wearLog: WearLogEntry[];
  wishlist: WishlistItem[];
}

/**
 * Entfernt Verweise auf Einträge, die es nicht mehr gibt (z. B. Outfits mit gelöschten
 * Kleidungsstücken). Gibt dieselben Array-Instanzen zurück, wenn nichts zu reparieren war.
 */
export function repairReferences(data: ClosetData): ClosetData {
  const itemIds = new Set(data.items.map((it) => it.id));

  const outfits = pruneReferences(
    data.outfits,
    (o) => o.itemIds,
    itemIds,
    (o, ids) => (ids.length > 0 ? { ...o, itemIds: ids } : null)
  );
  const outfitIds = new Set(outfits.map((o) => o.id));

  let trips = pruneReferences(
    data.trips,
    (t) => t.outfitIds,
    outfitIds,
    (t, ids) => ({ ...t, outfitIds: ids })
  );
  trips = pruneReferences(trips, (t) => t.packItemIds, itemIds, (t, ids) => ({
    ...t,
    packItemIds: ids,
  }));
  trips = pruneReferences(trips, (t) => t.packedItemIds, itemIds, (t, ids) => ({
    ...t,
    packedItemIds: ids,
  }));

  let wearLog = pruneReferences(
    data.wearLog,
    (e) => e.itemIds,
    itemIds,
    (e, ids) => (ids.length > 0 ? { ...e, itemIds: ids } : null)
  );
  if (wearLog.some((e) => e.outfitId && !outfitIds.has(e.outfitId))) {
    wearLog = wearLog.map((e) =>
      e.outfitId && !outfitIds.has(e.outfitId) ? { ...e, outfitId: undefined } : e
    );
  }

  return { ...data, outfits, trips, wearLog };
}

function pruneReferences<T>(
  list: T[],
  getIds: (entry: T) => string[],
  validIds: Set<string>,
  rebuild: (entry: T, ids: string[]) => T | null
): T[] {
  let changed = false;
  const result: T[] = [];
  for (const entry of list) {
    const ids = getIds(entry);
    const kept = ids.filter((id) => validIds.has(id));
    if (kept.length === ids.length) {
      result.push(entry);
      continue;
    }
    changed = true;
    const rebuilt = rebuild(entry, kept);
    if (rebuilt) result.push(rebuilt);
  }
  return changed ? result : list;
}
