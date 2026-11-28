import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Alert } from 'react-native';
import type {
  ClothingItem,
  NewClothingItem,
  NewTrip,
  NewWishlistItem,
  Outfit,
  Trip,
  WearLogEntry,
  WishlistItem,
} from '../types';
import {
  clearStoredCloset,
  loadCloset,
  saveHomeCity,
  saveItems,
  saveOutfits,
  saveTrips,
  saveWearLog,
  saveWishlist,
  setWriteErrorListener,
} from '../storage/closetStorage';
import { deleteAllImages, deleteImage, deleteOrphanedImages } from '../storage/imageStorage';
import { repairReferences, type ClosetData } from '../storage/sanitize';
import { createId } from '../utils/id';
import { getPackedItemIds } from '../utils/packing';
import { getPackReminderDate, parseISODate, toISODate } from '../utils/tripUtils';
import { cleanText, isISODate, LIMITS } from '../utils/validation';
import { buildWearIndex, findWearEntryForDay, type ItemWearInfo } from '../utils/wearStats';
import {
  cancelAllNotifications,
  cancelNotification,
  getScheduledNotificationIds,
  hasNotificationPermission,
  scheduleNotificationAt,
  sendImmediateNotification,
} from '../services/notifications';
import {
  DEFAULT_NOTIFICATION_PREFS,
  loadNotificationPrefs,
  resetNotificationPrefs,
  saveNotificationPrefs,
  type NotificationPrefs,
} from '../services/preferences';
import { clearRemoveBgApiKey } from '../services/settings';

const LAUNDRY_FULL_THRESHOLD = 8;

function schedulePackReminder(
  trip: Pick<Trip, 'name' | 'startDate'>,
  options?: { askForPermission?: boolean }
): Promise<string | undefined> {
  return scheduleNotificationAt(
    getPackReminderDate(trip.startDate),
    'Reise steht bevor 🧳',
    `Deine Reise „${trip.name}“ startet morgen – schon eingepackt?`,
    options
  );
}

export type ClosetStatus = 'loading' | 'ready' | 'error';

interface ClosetContextValue {
  items: ClothingItem[];
  outfits: Outfit[];
  trips: Trip[];
  wearLog: WearLogEntry[];
  wishlist: WishlistItem[];
  homeCity: string;
  status: ClosetStatus;
  isLoading: boolean;
  /** Lädt die gespeicherten Daten erneut (nach einem Ladefehler). */
  reload: () => void;
  visibleItems: ClothingItem[];
  laundryItems: ClothingItem[];
  itemsById: Map<string, ClothingItem>;
  outfitsById: Map<string, Outfit>;
  /** Teile, die für eine laufende oder anstehende Reise bereits im Koffer liegen. */
  packedItemIds: ReadonlySet<string>;
  /** Trage-Statistik je Kleidungsstück, einmal pro Datenänderung berechnet. */
  wearIndex: Map<string, ItemWearInfo>;
  addItem: (item: NewClothingItem) => string;
  /** Legt mehrere Teile in einem Schritt an (Schnell-Erfassung). */
  addItems: (items: NewClothingItem[]) => string[];
  updateItem: (id: string, changes: Partial<ClothingItem>) => void;
  deleteItem: (id: string) => void;
  deleteItems: (ids: string[]) => void;
  toggleLaundry: (id: string) => void;
  addItemsToLaundry: (ids: string[]) => void;
  /** Nimmt Teile aus der Wäsche und merkt sich den Waschzeitpunkt. */
  markItemsWashed: (ids: string[]) => void;
  addOutfit: (itemIds: string[], name?: string) => string;
  addOutfits: (newOutfitsData: { itemIds: string[]; name?: string }[]) => string[];
  updateOutfit: (id: string, changes: { name?: string; itemIds?: string[] }) => void;
  toggleFavoriteOutfit: (id: string) => void;
  deleteOutfit: (id: string) => void;
  addTrip: (trip: NewTrip) => string;
  updateTrip: (id: string, changes: Partial<Trip>) => void;
  deleteTrip: (id: string) => void;
  /** Setzt einzelne Teile auf die Packliste einer Reise. */
  addItemsToTrip: (tripId: string, itemIds: string[]) => void;
  /** Nimmt ein einzeln ergänztes Teil wieder von der Packliste. */
  removeItemFromTrip: (tripId: string, itemId: string) => void;
  /** Hakt Teile der Packliste als eingepackt ab bzw. nimmt den Haken zurück. */
  setItemsPacked: (tripId: string, itemIds: string[], packed: boolean) => void;
  /** Trägt einen Tragetag ein – ohne Datum für heute. Künftige Tage werden ignoriert. */
  logWear: (itemIds: string[], outfitId?: string, dateISO?: string) => void;
  deleteWearLogEntry: (id: string) => void;
  /** Trägt "an diesem Tag getragen" ein bzw. nimmt es zurück. Gibt den neuen Zustand zurück. */
  toggleWornOn: (dateISO: string, itemIds: string[], outfitId?: string) => boolean;
  /** Wie `toggleWornOn` für den heutigen Tag. */
  toggleWornToday: (itemIds: string[], outfitId?: string) => boolean;
  notificationPrefs: NotificationPrefs;
  setNotificationPrefs: (changes: Partial<NotificationPrefs>) => void;
  setHomeCity: (city: string) => void;
  addWishlistItem: (item: NewWishlistItem) => string;
  updateWishlistItem: (id: string, changes: Partial<WishlistItem>) => void;
  deleteWishlistItem: (id: string) => void;
  /** Verschiebt einen Wunsch in den Kleiderschrank und gibt die ID des neuen Teils zurück. */
  buyWishlistItem: (id: string) => string | null;
  /** Ersetzt den gesamten Datenbestand (Wiederherstellen eines Backups). */
  replaceAllData: (data: ClosetData & { homeCity: string }) => Promise<void>;
  /** Löscht unwiderruflich alle Daten, Fotos, Erinnerungen und den remove.bg-Key. */
  clearAllData: () => Promise<void>;
}

const ClosetContext = createContext<ClosetContextValue | undefined>(undefined);

/**
 * Hält eine Liste gleichzeitig als React-State (fürs Rendern) und in einer Ref (für
 * Änderungen). Änderungen lesen immer den neuesten Stand aus der Ref – so gehen auch bei
 * mehreren Aktionen innerhalb eines Renders keine Updates verloren.
 */
function usePersistedList<T>(save: (next: T[]) => void) {
  const [value, setValue] = useState<T[]>([]);
  const ref = useRef<T[]>([]);

  const hydrate = useCallback((next: T[]) => {
    ref.current = next;
    setValue(next);
  }, []);

  const commit = useCallback(
    (next: T[]) => {
      if (next === ref.current) return;
      ref.current = next;
      setValue(next);
      save(next);
    },
    [save]
  );

  return { value, ref, hydrate, commit };
}

function normalizeTrip(trip: Trip): Trip {
  const startDate = trip.startDate;
  const endDate = isISODate(trip.endDate) && trip.endDate >= startDate ? trip.endDate : startDate;
  return {
    ...trip,
    name: cleanText(trip.name, LIMITS.name) || 'Reise',
    destination: cleanText(trip.destination, LIMITS.city),
    endDate,
    outfitIds: [...new Set(trip.outfitIds)],
    packItemIds: [...new Set(trip.packItemIds)],
    packedItemIds: [...new Set(trip.packedItemIds)],
  };
}

export function ClosetProvider({ children }: { children: React.ReactNode }) {
  const items = usePersistedList<ClothingItem>(saveItems);
  const outfits = usePersistedList<Outfit>(saveOutfits);
  const trips = usePersistedList<Trip>(saveTrips);
  const wearLog = usePersistedList<WearLogEntry>(saveWearLog);
  const wishlist = usePersistedList<WishlistItem>(saveWishlist);
  const [homeCity, setHomeCityState] = useState('');
  const [status, setStatus] = useState<ClosetStatus>('loading');
  const [notificationPrefs, setNotificationPrefsState] = useState(DEFAULT_NOTIFICATION_PREFS);
  const notificationPrefsRef = useRef(DEFAULT_NOTIFICATION_PREFS);

  const previousLaundryCount = useRef<number | null>(null);
  const reminderQueue = useRef<Promise<void>>(Promise.resolve());

  // Die hydrate/commit-Funktionen sind stabil; als lokale Konstanten lassen sie sich in den
  // Callbacks unten verwenden, ohne dass diese bei jedem Render neu entstehen.
  const { ref: itemsRef, commit: commitItems, hydrate: hydrateItems } = items;
  const { ref: outfitsRef, commit: commitOutfits, hydrate: hydrateOutfits } = outfits;
  const { ref: tripsRef, commit: commitTrips, hydrate: hydrateTrips } = trips;
  const { ref: wearLogRef, commit: commitWearLog, hydrate: hydrateWearLog } = wearLog;
  const { ref: wishlistRef, commit: commitWishlist, hydrate: hydrateWishlist } = wishlist;

  const setTripReminderId = useCallback(
    (tripId: string, notificationId: string | undefined) => {
      const current = tripsRef.current;
      if (!current.some((t) => t.id === tripId)) {
        // Reise wurde inzwischen gelöscht - die frisch geplante Erinnerung wieder entfernen.
        if (notificationId) cancelNotification(notificationId);
        return;
      }
      commitTrips(
        current.map((t) =>
          t.id === tripId ? { ...t, packReminderNotificationId: notificationId } : t
        )
      );
    },
    [tripsRef, commitTrips]
  );

  /** Plant die Pack-Erinnerung einer Reise neu. Läuft strikt nacheinander. */
  const refreshTripReminder = useCallback(
    (tripId: string) => {
      reminderQueue.current = reminderQueue.current
        .then(async () => {
          const trip = tripsRef.current.find((t) => t.id === tripId);
          if (!trip) return;
          if (trip.packReminderNotificationId) {
            await cancelNotification(trip.packReminderNotificationId);
          }
          setTripReminderId(
            tripId,
            notificationPrefsRef.current.tripReminders ? await schedulePackReminder(trip) : undefined
          );
        })
        .catch(() => {});
    },
    [tripsRef, setTripReminderId]
  );

  /**
   * Stellt beim Start verloren gegangene Erinnerungen wieder her (z. B. nach einer
   * Neuinstallation) – ohne dabei ungefragt den Berechtigungs-Dialog zu öffnen.
   */
  const restoreMissingReminders = useCallback(() => {
    reminderQueue.current = reminderQueue.current
      .then(async () => {
        if (!notificationPrefsRef.current.tripReminders) return;
        if (!(await hasNotificationPermission())) return;
        const scheduled = await getScheduledNotificationIds();
        if (!scheduled) return;
        for (const trip of tripsRef.current) {
          const isDue = getPackReminderDate(trip.startDate).getTime() > Date.now();
          const isScheduled =
            trip.packReminderNotificationId !== undefined &&
            scheduled.has(trip.packReminderNotificationId);
          if (isDue && !isScheduled) {
            const id = await schedulePackReminder(trip, { askForPermission: false });
            if (id) setTripReminderId(trip.id, id);
          }
        }
      })
      .catch(() => {});
  }, [tripsRef, setTripReminderId]);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const prefs = await loadNotificationPrefs();
      notificationPrefsRef.current = prefs;
      setNotificationPrefsState(prefs);
      const data = await loadCloset();
      hydrateItems(data.items);
      hydrateOutfits(data.outfits);
      hydrateTrips(data.trips);
      hydrateWearLog(data.wearLog);
      hydrateWishlist(data.wishlist);
      setHomeCityState(data.homeCity);
      previousLaundryCount.current = data.items.filter((it) => it.inLaundry).length;
      setStatus('ready');

      if (data.wasMigrated) {
        // Umgestellte Daten sofort sichern, damit die Umstellung nur einmal nötig ist.
        saveItems(data.items);
        saveTrips(data.trips);
      }

      if (data.hadCorruptData) {
        Alert.alert(
          'Daten teilweise unlesbar',
          'Ein Teil der gespeicherten Daten war beschädigt und konnte nicht geladen werden. ' +
            'Die App wurde für diesen Bereich zurückgesetzt; die Fotos bleiben erhalten.'
        );
      } else {
        // Nur aufräumen, wenn alle Daten sicher gelesen wurden - sonst könnten Fotos
        // gelöscht werden, deren Einträge lediglich nicht geladen werden konnten.
        deleteOrphanedImages([...data.items, ...data.wishlist].map((it) => it.imageUri));
      }
      restoreMissingReminders();
    } catch {
      setStatus('error');
    }
  }, [
    hydrateItems,
    hydrateOutfits,
    hydrateTrips,
    hydrateWearLog,
    hydrateWishlist,
    restoreMissingReminders,
  ]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    let alreadyWarned = false;
    setWriteErrorListener(() => {
      if (alreadyWarned) return;
      alreadyWarned = true;
      Alert.alert(
        'Speichern fehlgeschlagen',
        'Deine letzte Änderung konnte nicht gesichert werden. Bitte prüfe, ob auf dem Gerät ' +
          'noch Speicherplatz frei ist.'
      );
    });
    return () => setWriteErrorListener(null);
  }, []);

  /** Entfernt nach dem Löschen alle Verweise auf nicht mehr vorhandene Einträge. */
  const pruneDanglingReferences = useCallback(() => {
    const repaired = repairReferences({
      items: itemsRef.current,
      outfits: outfitsRef.current,
      trips: tripsRef.current,
      wearLog: wearLogRef.current,
      wishlist: wishlistRef.current,
    });
    commitOutfits(repaired.outfits);
    commitTrips(repaired.trips);
    commitWearLog(repaired.wearLog);
  }, [
    itemsRef,
    outfitsRef,
    tripsRef,
    wearLogRef,
    wishlistRef,
    commitOutfits,
    commitTrips,
    commitWearLog,
  ]);

  const updateItemsWhere = useCallback(
    (ids: string[], change: (item: ClothingItem) => ClothingItem) => {
      const idSet = new Set(ids);
      let changed = false;
      const next = itemsRef.current.map((it) => {
        if (!idSet.has(it.id)) return it;
        const updated = change(it);
        if (updated !== it) changed = true;
        return updated;
      });
      if (changed) commitItems(next);
    },
    [itemsRef, commitItems]
  );

  const addItems = useCallback(
    (newItemsData: NewClothingItem[]) => {
      const now = Date.now();
      // Leicht versetzte Zeitstempel, damit "Neueste zuerst" die Auswahl-Reihenfolge behält.
      const newItems: ClothingItem[] = newItemsData.map((item, index) => ({
        ...item,
        name: cleanText(item.name, LIMITS.name),
        size: cleanText(item.size, LIMITS.size) || undefined,
        id: createId(),
        createdAt: now + (newItemsData.length - 1 - index),
      }));
      if (newItems.length > 0) commitItems([...newItems, ...itemsRef.current]);
      return newItems.map((item) => item.id);
    },
    [itemsRef, commitItems]
  );

  const addItem = useCallback((item: NewClothingItem) => addItems([item])[0], [addItems]);

  const updateItem = useCallback(
    (id: string, changes: Partial<ClothingItem>) => {
      updateItemsWhere([id], (it) => {
        const next = { ...it, ...changes, id: it.id, createdAt: it.createdAt };
        if ('name' in changes) next.name = cleanText(changes.name, LIMITS.name);
        if ('size' in changes) next.size = cleanText(changes.size, LIMITS.size) || undefined;
        return next;
      });
    },
    [updateItemsWhere]
  );

  const deleteItems = useCallback(
    (ids: string[]) => {
      const idSet = new Set(ids);
      const remaining: ClothingItem[] = [];
      for (const item of itemsRef.current) {
        if (idSet.has(item.id)) {
          deleteImage(item.imageUri);
        } else {
          remaining.push(item);
        }
      }
      if (remaining.length === itemsRef.current.length) return;
      commitItems(remaining);
      pruneDanglingReferences();
    },
    [itemsRef, commitItems, pruneDanglingReferences]
  );

  const deleteItem = useCallback((id: string) => deleteItems([id]), [deleteItems]);

  const addItemsToLaundry = useCallback(
    (ids: string[]) => updateItemsWhere(ids, (it) => (it.inLaundry ? it : { ...it, inLaundry: true })),
    [updateItemsWhere]
  );

  const markItemsWashed = useCallback(
    (ids: string[]) => {
      const washedAt = Date.now();
      updateItemsWhere(ids, (it) =>
        it.inLaundry ? { ...it, inLaundry: false, lastWashedAt: washedAt } : it
      );
    },
    [updateItemsWhere]
  );

  const toggleLaundry = useCallback(
    (id: string) => {
      const item = itemsRef.current.find((it) => it.id === id);
      if (!item) return;
      if (item.inLaundry) {
        markItemsWashed([id]);
      } else {
        addItemsToLaundry([id]);
      }
    },
    [itemsRef, markItemsWashed, addItemsToLaundry]
  );

  const addOutfits = useCallback(
    (newOutfitsData: { itemIds: string[]; name?: string }[]) => {
      const knownItemIds = new Set(itemsRef.current.map((it) => it.id));
      const now = Date.now();
      const newOutfits: Outfit[] = [];
      for (const data of newOutfitsData) {
        const itemIds = [...new Set(data.itemIds)].filter((id) => knownItemIds.has(id));
        if (itemIds.length === 0) continue;
        newOutfits.push({
          id: createId(),
          name: cleanText(data.name, LIMITS.name) || undefined,
          itemIds,
          isFavorite: false,
          createdAt: now,
        });
      }
      if (newOutfits.length > 0) commitOutfits([...newOutfits, ...outfitsRef.current]);
      return newOutfits.map((o) => o.id);
    },
    [itemsRef, outfitsRef, commitOutfits]
  );

  const addOutfit = useCallback(
    (itemIds: string[], name?: string) => addOutfits([{ itemIds, name }])[0] ?? '',
    [addOutfits]
  );

  const updateOutfit = useCallback(
    (id: string, changes: { name?: string; itemIds?: string[] }) => {
      const knownItemIds = new Set(itemsRef.current.map((it) => it.id));
      commitOutfits(
        outfitsRef.current.map((outfit) => {
          if (outfit.id !== id) return outfit;
          const next = { ...outfit };
          if ('name' in changes) next.name = cleanText(changes.name, LIMITS.name) || undefined;
          if (changes.itemIds) {
            const itemIds = [...new Set(changes.itemIds)].filter((itemId) =>
              knownItemIds.has(itemId)
            );
            // Ein Outfit ohne Teile gibt es nicht - dann bleibt die bisherige Auswahl.
            if (itemIds.length > 0) next.itemIds = itemIds;
          }
          return next;
        })
      );
    },
    [itemsRef, outfitsRef, commitOutfits]
  );

  const toggleFavoriteOutfit = useCallback(
    (id: string) =>
      commitOutfits(
        outfitsRef.current.map((o) => (o.id === id ? { ...o, isFavorite: !o.isFavorite } : o))
      ),
    [outfitsRef, commitOutfits]
  );

  const deleteOutfit = useCallback(
    (id: string) => {
      commitOutfits(outfitsRef.current.filter((o) => o.id !== id));
      pruneDanglingReferences();
    },
    [outfitsRef, commitOutfits, pruneDanglingReferences]
  );

  const addTrip = useCallback(
    (trip: NewTrip) => {
      const newTrip = normalizeTrip({
        ...trip,
        packItemIds: [],
        packedItemIds: [],
        packReminderNotificationId: undefined,
        id: createId(),
        createdAt: Date.now(),
      });
      commitTrips([newTrip, ...tripsRef.current]);
      refreshTripReminder(newTrip.id);
      return newTrip.id;
    },
    [tripsRef, commitTrips, refreshTripReminder]
  );

  const updateTrip = useCallback(
    (id: string, changes: Partial<Trip>) => {
      const before = tripsRef.current.find((t) => t.id === id);
      if (!before) return;
      if (changes.startDate !== undefined && !isISODate(changes.startDate)) return;
      const merged = { ...before, ...changes, id: before.id, createdAt: before.createdAt };
      // Wird der Beginn hinter das bisherige Ende geschoben, wandert das Ende mit.
      if (changes.endDate === undefined && merged.endDate < merged.startDate) {
        merged.endDate = merged.startDate;
      }
      const after = normalizeTrip(merged);
      commitTrips(tripsRef.current.map((t) => (t.id === id ? after : t)));
      if (after.name !== before.name || after.startDate !== before.startDate) {
        refreshTripReminder(id);
      }
    },
    [tripsRef, commitTrips, refreshTripReminder]
  );

  const deleteTrip = useCallback(
    (id: string) => {
      const target = tripsRef.current.find((t) => t.id === id);
      if (!target) return;
      if (target.packReminderNotificationId) {
        cancelNotification(target.packReminderNotificationId);
      }
      commitTrips(tripsRef.current.filter((t) => t.id !== id));
    },
    [tripsRef, commitTrips]
  );

  const updateTripLists = useCallback(
    (tripId: string, change: (trip: Trip) => Partial<Trip>) => {
      const knownItemIds = new Set(itemsRef.current.map((it) => it.id));
      commitTrips(
        tripsRef.current.map((trip) => {
          if (trip.id !== tripId) return trip;
          const next = { ...trip, ...change(trip) };
          return {
            ...next,
            packItemIds: [...new Set(next.packItemIds)].filter((id) => knownItemIds.has(id)),
            packedItemIds: [...new Set(next.packedItemIds)].filter((id) => knownItemIds.has(id)),
          };
        })
      );
    },
    [itemsRef, tripsRef, commitTrips]
  );

  const addItemsToTrip = useCallback(
    (tripId: string, itemIds: string[]) =>
      updateTripLists(tripId, (trip) => ({ packItemIds: [...trip.packItemIds, ...itemIds] })),
    [updateTripLists]
  );

  const removeItemFromTrip = useCallback(
    (tripId: string, itemId: string) =>
      updateTripLists(tripId, (trip) => ({
        packItemIds: trip.packItemIds.filter((id) => id !== itemId),
        packedItemIds: trip.packedItemIds.filter((id) => id !== itemId),
      })),
    [updateTripLists]
  );

  const setItemsPacked = useCallback(
    (tripId: string, itemIds: string[], packed: boolean) => {
      const affected = new Set(itemIds);
      updateTripLists(tripId, (trip) => ({
        packedItemIds: packed
          ? [...trip.packedItemIds, ...itemIds]
          : trip.packedItemIds.filter((id) => !affected.has(id)),
      }));
    },
    [updateTripLists]
  );

  const logWear = useCallback(
    (itemIds: string[], outfitId?: string, dateISO?: string) => {
      if (itemIds.length === 0) return;
      const today = toISODate(new Date());
      const date = dateISO ?? today;
      if (!isISODate(date) || date > today) return;
      // Nachgetragene Tage bekommen die Tagesmitte als Zeitpunkt. So zählen sie für
      // "zuletzt getragen" und "seit der Wäsche" am richtigen Tag.
      const wornAt = date === today ? Date.now() : parseISODate(date).setHours(12, 0, 0, 0);
      const newEntry: WearLogEntry = {
        id: createId(),
        date,
        itemIds: [...new Set(itemIds)],
        outfitId,
        createdAt: wornAt,
      };
      commitWearLog([newEntry, ...wearLogRef.current]);
    },
    [wearLogRef, commitWearLog]
  );

  const deleteWearLogEntry = useCallback(
    (id: string) => commitWearLog(wearLogRef.current.filter((entry) => entry.id !== id)),
    [wearLogRef, commitWearLog]
  );

  const toggleWornOn = useCallback(
    (dateISO: string, itemIds: string[], outfitId?: string) => {
      const existing = findWearEntryForDay(wearLogRef.current, dateISO, itemIds, outfitId);
      if (existing) {
        deleteWearLogEntry(existing.id);
        return false;
      }
      logWear(itemIds, outfitId, dateISO);
      return true;
    },
    [wearLogRef, deleteWearLogEntry, logWear]
  );

  const toggleWornToday = useCallback(
    (itemIds: string[], outfitId?: string) =>
      toggleWornOn(toISODate(new Date()), itemIds, outfitId),
    [toggleWornOn]
  );

  const setNotificationPrefs = useCallback(
    (changes: Partial<NotificationPrefs>) => {
      const previous = notificationPrefsRef.current;
      const next = { ...previous, ...changes };
      notificationPrefsRef.current = next;
      setNotificationPrefsState(next);
      saveNotificationPrefs(next);
      if (next.tripReminders !== previous.tripReminders) {
        // Ein- wie Ausschalten läuft über dieselbe Stelle: Sie plant neu oder entfernt nur.
        for (const trip of tripsRef.current) refreshTripReminder(trip.id);
      }
    },
    [tripsRef, refreshTripReminder]
  );

  const setHomeCity = useCallback((city: string) => {
    const cleaned = cleanText(city, LIMITS.city);
    setHomeCityState(cleaned);
    saveHomeCity(cleaned);
  }, []);

  const addWishlistItem = useCallback(
    (item: NewWishlistItem) => {
      const newItem: WishlistItem = {
        ...item,
        name: cleanText(item.name, LIMITS.name) || 'Wunsch',
        id: createId(),
        createdAt: Date.now(),
      };
      commitWishlist([newItem, ...wishlistRef.current]);
      return newItem.id;
    },
    [wishlistRef, commitWishlist]
  );

  const updateWishlistItem = useCallback(
    (id: string, changes: Partial<WishlistItem>) =>
      commitWishlist(
        wishlistRef.current.map((it) => {
          if (it.id !== id) return it;
          const next = { ...it, ...changes, id: it.id, createdAt: it.createdAt };
          if ('name' in changes) next.name = cleanText(changes.name, LIMITS.name) || it.name;
          return next;
        })
      ),
    [wishlistRef, commitWishlist]
  );

  const deleteWishlistItem = useCallback(
    (id: string) => {
      const target = wishlistRef.current.find((it) => it.id === id);
      if (!target) return;
      deleteImage(target.imageUri);
      commitWishlist(wishlistRef.current.filter((it) => it.id !== id));
    },
    [wishlistRef, commitWishlist]
  );

  const buyWishlistItem = useCallback(
    (id: string) => {
      const target = wishlistRef.current.find((it) => it.id === id);
      if (!target) return null;
      // Das Foto wandert unverändert mit in den Kleiderschrank - es wird nichts kopiert.
      const newItemId = addItem({
        name: target.name,
        imageUri: target.imageUri,
        category: target.category ?? 'oberteil',
        colorIds: [],
        styles: [],
        inLaundry: false,
      });
      commitWishlist(wishlistRef.current.filter((it) => it.id !== id));
      return newItemId;
    },
    [wishlistRef, commitWishlist, addItem]
  );

  const replaceAllData = useCallback(
    async (data: ClosetData & { homeCity: string }) => {
      await cancelAllNotifications();
      const repaired = repairReferences(data);
      commitItems(repaired.items);
      commitOutfits(repaired.outfits);
      // Erinnerungs-IDs eines anderen Geräts/Stands sind hier wertlos.
      commitTrips(repaired.trips.map((t) => ({ ...t, packReminderNotificationId: undefined })));
      commitWearLog(repaired.wearLog);
      commitWishlist(repaired.wishlist);
      const city = cleanText(data.homeCity, LIMITS.city);
      setHomeCityState(city);
      saveHomeCity(city);
      // Kein "Korb ist voll"-Hinweis nur weil ein Backup eingespielt wurde.
      previousLaundryCount.current = repaired.items.filter((it) => it.inLaundry).length;
      restoreMissingReminders();
    },
    [commitItems, commitOutfits, commitTrips, commitWearLog, commitWishlist, restoreMissingReminders]
  );

  const clearAllData = useCallback(async () => {
    await cancelAllNotifications();
    await clearStoredCloset();
    deleteAllImages();
    await clearRemoveBgApiKey();
    await resetNotificationPrefs();
    notificationPrefsRef.current = DEFAULT_NOTIFICATION_PREFS;
    setNotificationPrefsState(DEFAULT_NOTIFICATION_PREFS);
    hydrateItems([]);
    hydrateOutfits([]);
    hydrateTrips([]);
    hydrateWearLog([]);
    hydrateWishlist([]);
    setHomeCityState('');
    previousLaundryCount.current = 0;
  }, [hydrateItems, hydrateOutfits, hydrateTrips, hydrateWearLog, hydrateWishlist]);

  const itemList = items.value;
  const outfitList = outfits.value;
  const tripList = trips.value;
  const wearEntries = wearLog.value;
  const visibleItems = useMemo(() => itemList.filter((it) => !it.inLaundry), [itemList]);
  const laundryItems = useMemo(() => itemList.filter((it) => it.inLaundry), [itemList]);
  const itemsById = useMemo(() => new Map(itemList.map((it) => [it.id, it])), [itemList]);
  const outfitsById = useMemo(() => new Map(outfitList.map((o) => [o.id, o])), [outfitList]);
  const packedItemIds = useMemo(
    () => getPackedItemIds(tripList, outfitsById, itemsById),
    [tripList, outfitsById, itemsById]
  );
  const wearIndex = useMemo(() => buildWearIndex(itemList, wearEntries), [itemList, wearEntries]);

  // Nur benachrichtigen, wenn der Korb in dieser Sitzung voll WIRD - nicht bei jedem
  // App-Start, bei dem er bereits voll ist.
  const laundryCount = laundryItems.length;
  useEffect(() => {
    if (status !== 'ready') return;
    const previous = previousLaundryCount.current;
    previousLaundryCount.current = laundryCount;
    if (
      notificationPrefsRef.current.laundryFull &&
      previous !== null &&
      previous < LAUNDRY_FULL_THRESHOLD &&
      laundryCount >= LAUNDRY_FULL_THRESHOLD
    ) {
      sendImmediateNotification(
        'Wäschekorb ist voll 🧺',
        `${laundryCount} Kleidungsstücke warten auf die Wäsche.`
      );
    }
  }, [laundryCount, status]);

  const value = useMemo<ClosetContextValue>(
    () => ({
      items: itemList,
      outfits: outfitList,
      trips: tripList,
      wearLog: wearEntries,
      wishlist: wishlist.value,
      homeCity,
      status,
      isLoading: status === 'loading',
      reload: load,
      visibleItems,
      laundryItems,
      itemsById,
      outfitsById,
      packedItemIds,
      wearIndex,
      addItem,
      addItems,
      updateItem,
      deleteItem,
      deleteItems,
      toggleLaundry,
      addItemsToLaundry,
      markItemsWashed,
      addOutfit,
      addOutfits,
      updateOutfit,
      toggleFavoriteOutfit,
      deleteOutfit,
      addTrip,
      updateTrip,
      deleteTrip,
      addItemsToTrip,
      removeItemFromTrip,
      setItemsPacked,
      logWear,
      deleteWearLogEntry,
      toggleWornOn,
      toggleWornToday,
      notificationPrefs,
      setNotificationPrefs,
      setHomeCity,
      addWishlistItem,
      updateWishlistItem,
      deleteWishlistItem,
      buyWishlistItem,
      replaceAllData,
      clearAllData,
    }),
    [
      itemList,
      outfitList,
      tripList,
      wearEntries,
      wishlist.value,
      homeCity,
      status,
      load,
      visibleItems,
      laundryItems,
      itemsById,
      outfitsById,
      packedItemIds,
      wearIndex,
      addItem,
      addItems,
      updateItem,
      deleteItem,
      deleteItems,
      toggleLaundry,
      addItemsToLaundry,
      markItemsWashed,
      addOutfit,
      addOutfits,
      updateOutfit,
      toggleFavoriteOutfit,
      deleteOutfit,
      addTrip,
      updateTrip,
      deleteTrip,
      addItemsToTrip,
      removeItemFromTrip,
      setItemsPacked,
      logWear,
      deleteWearLogEntry,
      toggleWornOn,
      toggleWornToday,
      notificationPrefs,
      setNotificationPrefs,
      setHomeCity,
      addWishlistItem,
      updateWishlistItem,
      deleteWishlistItem,
      buyWishlistItem,
      replaceAllData,
      clearAllData,
    ]
  );

  return <ClosetContext.Provider value={value}>{children}</ClosetContext.Provider>;
}

export function useCloset(): ClosetContextValue {
  const ctx = useContext(ClosetContext);
  if (!ctx) {
    throw new Error('useCloset muss innerhalb von ClosetProvider verwendet werden');
  }
  return ctx;
}
