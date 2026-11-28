import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
  loadHomeCity,
  loadItems,
  loadOutfits,
  loadTrips,
  loadWearLog,
  loadWishlist,
  saveHomeCity,
  saveItems,
  saveOutfits,
  saveTrips,
  saveWearLog,
  saveWishlist,
} from '../storage/closetStorage';
import { copyImagePermanently, deleteImage } from '../storage/imageStorage';
import { getPackReminderDate, toISODate } from '../utils/tripUtils';
import {
  cancelNotification,
  scheduleNotificationAt,
  sendImmediateNotification,
} from '../services/notifications';

const LAUNDRY_FULL_THRESHOLD = 8;

async function schedulePackReminder(trip: {
  name: string;
  startDate: string;
}): Promise<string | undefined> {
  const reminderDate = getPackReminderDate(trip.startDate);
  return scheduleNotificationAt(
    reminderDate,
    'Reise steht bevor 🧳',
    `Deine Reise "${trip.name}" startet morgen – schon eingepackt?`
  );
}

interface ClosetContextValue {
  items: ClothingItem[];
  outfits: Outfit[];
  trips: Trip[];
  wearLog: WearLogEntry[];
  homeCity: string;
  isLoading: boolean;
  visibleItems: ClothingItem[];
  laundryItems: ClothingItem[];
  vacationItems: ClothingItem[];
  addItem: (item: NewClothingItem) => Promise<void>;
  updateItem: (id: string, changes: Partial<ClothingItem>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  deleteItems: (ids: string[]) => Promise<void>;
  toggleLaundry: (id: string) => Promise<void>;
  togglePacked: (id: string) => Promise<void>;
  addItemsToLaundry: (ids: string[]) => Promise<void>;
  addItemsToVacation: (ids: string[]) => Promise<void>;
  addOutfit: (itemIds: string[], name?: string) => Promise<string>;
  addOutfits: (newOutfitsData: { itemIds: string[]; name?: string }[]) => Promise<string[]>;
  toggleFavoriteOutfit: (id: string) => Promise<void>;
  deleteOutfit: (id: string) => Promise<void>;
  addTrip: (trip: NewTrip) => Promise<void>;
  updateTrip: (id: string, changes: Partial<Trip>) => Promise<void>;
  deleteTrip: (id: string) => Promise<void>;
  logWear: (itemIds: string[], outfitId?: string) => Promise<void>;
  deleteWearLogEntry: (id: string) => Promise<void>;
  setHomeCity: (city: string) => Promise<void>;
  wishlist: WishlistItem[];
  addWishlistItem: (item: NewWishlistItem) => Promise<void>;
  updateWishlistItem: (id: string, changes: Partial<WishlistItem>) => Promise<void>;
  deleteWishlistItem: (id: string) => Promise<void>;
  buyWishlistItem: (id: string) => Promise<void>;
}

const ClosetContext = createContext<ClosetContextValue | undefined>(undefined);

export function ClosetProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ClothingItem[]>([]);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [wearLog, setWearLog] = useState<WearLogEntry[]>([]);
  const [homeCity, setHomeCityState] = useState('');
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [loadedItems, loadedOutfits, loadedTrips, loadedWearLog, loadedHomeCity, loadedWishlist] =
        await Promise.all([
          loadItems(),
          loadOutfits(),
          loadTrips(),
          loadWearLog(),
          loadHomeCity(),
          loadWishlist(),
        ]);
      setItems(loadedItems);
      setOutfits(loadedOutfits);
      setTrips(loadedTrips);
      setWearLog(loadedWearLog);
      setHomeCityState(loadedHomeCity);
      setWishlist(loadedWishlist);
      setIsLoading(false);
    })();
  }, []);

  const persistItems = useCallback((next: ClothingItem[]) => {
    setItems(next);
    saveItems(next);
  }, []);

  const persistOutfits = useCallback((next: Outfit[]) => {
    setOutfits(next);
    saveOutfits(next);
  }, []);

  const persistTrips = useCallback((next: Trip[]) => {
    setTrips(next);
    saveTrips(next);
  }, []);

  const persistWearLog = useCallback((next: WearLogEntry[]) => {
    setWearLog(next);
    saveWearLog(next);
  }, []);

  const persistWishlist = useCallback((next: WishlistItem[]) => {
    setWishlist(next);
    saveWishlist(next);
  }, []);

  const addItem = useCallback(
    async (item: NewClothingItem) => {
      const newItem: ClothingItem = {
        ...item,
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        createdAt: Date.now(),
      };
      persistItems([newItem, ...items]);
    },
    [items, persistItems]
  );

  const updateItem = useCallback(
    async (id: string, changes: Partial<ClothingItem>) => {
      persistItems(items.map((it) => (it.id === id ? { ...it, ...changes } : it)));
    },
    [items, persistItems]
  );

  const deleteItem = useCallback(
    async (id: string) => {
      const target = items.find((it) => it.id === id);
      if (target) {
        deleteImage(target.imageUri);
      }
      persistItems(items.filter((it) => it.id !== id));
      persistOutfits(
        outfits
          .map((o) => ({ ...o, itemIds: o.itemIds.filter((itemId) => itemId !== id) }))
          .filter((o) => o.itemIds.length > 0)
      );
    },
    [items, outfits, persistItems, persistOutfits]
  );

  const deleteItems = useCallback(
    async (ids: string[]) => {
      const idSet = new Set(ids);
      for (const target of items) {
        if (idSet.has(target.id)) {
          deleteImage(target.imageUri);
        }
      }
      persistItems(items.filter((it) => !idSet.has(it.id)));
      persistOutfits(
        outfits
          .map((o) => ({ ...o, itemIds: o.itemIds.filter((itemId) => !idSet.has(itemId)) }))
          .filter((o) => o.itemIds.length > 0)
      );
    },
    [items, outfits, persistItems, persistOutfits]
  );

  const toggleLaundry = useCallback(
    async (id: string) => {
      persistItems(
        items.map((it) => {
          if (it.id !== id) return it;
          const nextInLaundry = !it.inLaundry;
          return {
            ...it,
            inLaundry: nextInLaundry,
            lastWashedAt: nextInLaundry ? it.lastWashedAt : Date.now(),
          };
        })
      );
    },
    [items, persistItems]
  );

  const togglePacked = useCallback(
    async (id: string) => {
      persistItems(
        items.map((it) =>
          it.id === id ? { ...it, packedForTrip: !it.packedForTrip } : it
        )
      );
    },
    [items, persistItems]
  );

  const addItemsToLaundry = useCallback(
    async (ids: string[]) => {
      const idSet = new Set(ids);
      persistItems(
        items.map((it) => (idSet.has(it.id) ? { ...it, inLaundry: true } : it))
      );
    },
    [items, persistItems]
  );

  const addItemsToVacation = useCallback(
    async (ids: string[]) => {
      const idSet = new Set(ids);
      persistItems(
        items.map((it) => (idSet.has(it.id) ? { ...it, packedForTrip: true } : it))
      );
    },
    [items, persistItems]
  );

  const addOutfit = useCallback(
    async (itemIds: string[], name?: string) => {
      const newOutfit: Outfit = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name,
        itemIds,
        isFavorite: false,
        createdAt: Date.now(),
      };
      persistOutfits([newOutfit, ...outfits]);
      return newOutfit.id;
    },
    [outfits, persistOutfits]
  );

  const addOutfits = useCallback(
    async (newOutfitsData: { itemIds: string[]; name?: string }[]) => {
      const newOutfits: Outfit[] = newOutfitsData.map((data) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name: data.name,
        itemIds: data.itemIds,
        isFavorite: false,
        createdAt: Date.now(),
      }));
      persistOutfits([...newOutfits, ...outfits]);
      return newOutfits.map((o) => o.id);
    },
    [outfits, persistOutfits]
  );

  const toggleFavoriteOutfit = useCallback(
    async (id: string) => {
      persistOutfits(
        outfits.map((o) => (o.id === id ? { ...o, isFavorite: !o.isFavorite } : o))
      );
    },
    [outfits, persistOutfits]
  );

  const deleteOutfit = useCallback(
    async (id: string) => {
      persistOutfits(outfits.filter((o) => o.id !== id));
    },
    [outfits, persistOutfits]
  );

  const addTrip = useCallback(
    async (trip: NewTrip) => {
      const newTrip: Trip = {
        ...trip,
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        createdAt: Date.now(),
      };
      const notificationId = await schedulePackReminder(newTrip);
      persistTrips([{ ...newTrip, packReminderNotificationId: notificationId }, ...trips]);
    },
    [trips, persistTrips]
  );

  const updateTrip = useCallback(
    async (id: string, changes: Partial<Trip>) => {
      const target = trips.find((t) => t.id === id);
      let finalChanges = changes;
      if (target && changes.startDate && changes.startDate !== target.startDate) {
        if (target.packReminderNotificationId) {
          await cancelNotification(target.packReminderNotificationId);
        }
        const notificationId = await schedulePackReminder({ ...target, ...changes });
        finalChanges = { ...changes, packReminderNotificationId: notificationId };
      }
      persistTrips(trips.map((t) => (t.id === id ? { ...t, ...finalChanges } : t)));
    },
    [trips, persistTrips]
  );

  const deleteTrip = useCallback(
    async (id: string) => {
      const target = trips.find((t) => t.id === id);
      if (target?.packReminderNotificationId) {
        await cancelNotification(target.packReminderNotificationId);
      }
      persistTrips(trips.filter((t) => t.id !== id));
    },
    [trips, persistTrips]
  );

  const logWear = useCallback(
    async (itemIds: string[], outfitId?: string) => {
      const newEntry: WearLogEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        date: toISODate(new Date()),
        itemIds,
        outfitId,
        createdAt: Date.now(),
      };
      persistWearLog([newEntry, ...wearLog]);
    },
    [wearLog, persistWearLog]
  );

  const deleteWearLogEntry = useCallback(
    async (id: string) => {
      persistWearLog(wearLog.filter((entry) => entry.id !== id));
    },
    [wearLog, persistWearLog]
  );

  const setHomeCity = useCallback(async (city: string) => {
    setHomeCityState(city);
    await saveHomeCity(city);
  }, []);

  const addWishlistItem = useCallback(
    async (item: NewWishlistItem) => {
      const newItem: WishlistItem = {
        ...item,
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        createdAt: Date.now(),
      };
      persistWishlist([newItem, ...wishlist]);
    },
    [wishlist, persistWishlist]
  );

  const updateWishlistItem = useCallback(
    async (id: string, changes: Partial<WishlistItem>) => {
      persistWishlist(wishlist.map((it) => (it.id === id ? { ...it, ...changes } : it)));
    },
    [wishlist, persistWishlist]
  );

  const deleteWishlistItem = useCallback(
    async (id: string) => {
      const target = wishlist.find((it) => it.id === id);
      if (target) {
        deleteImage(target.imageUri);
      }
      persistWishlist(wishlist.filter((it) => it.id !== id));
    },
    [wishlist, persistWishlist]
  );

  const buyWishlistItem = useCallback(
    async (id: string) => {
      const target = wishlist.find((it) => it.id === id);
      if (!target) return;
      const newImageUri = await copyImagePermanently(target.imageUri);
      await addItem({
        name: target.name,
        imageUri: newImageUri,
        category: target.category ?? 'oberteil',
        colorIds: [],
        styles: [],
        inLaundry: false,
        packedForTrip: false,
      });
      deleteImage(target.imageUri);
      persistWishlist(wishlist.filter((it) => it.id !== id));
    },
    [wishlist, persistWishlist, addItem]
  );

  const visibleItems = useMemo(() => items.filter((it) => !it.inLaundry), [items]);
  const laundryItems = useMemo(() => items.filter((it) => it.inLaundry), [items]);
  const vacationItems = useMemo(() => items.filter((it) => it.packedForTrip), [items]);

  const notifiedLaundryFullRef = useRef(false);
  useEffect(() => {
    if (isLoading) return;
    if (laundryItems.length >= LAUNDRY_FULL_THRESHOLD) {
      if (!notifiedLaundryFullRef.current) {
        notifiedLaundryFullRef.current = true;
        sendImmediateNotification(
          'Wäschekorb ist voll 🧺',
          `${laundryItems.length} Kleidungsstücke warten auf die Wäsche.`
        );
      }
    } else {
      notifiedLaundryFullRef.current = false;
    }
  }, [laundryItems.length, isLoading]);

  const value: ClosetContextValue = {
    items,
    outfits,
    trips,
    wearLog,
    homeCity,
    isLoading,
    visibleItems,
    laundryItems,
    vacationItems,
    addItem,
    updateItem,
    deleteItem,
    deleteItems,
    toggleLaundry,
    togglePacked,
    addItemsToLaundry,
    addItemsToVacation,
    addOutfit,
    addOutfits,
    toggleFavoriteOutfit,
    deleteOutfit,
    addTrip,
    updateTrip,
    deleteTrip,
    logWear,
    deleteWearLogEntry,
    setHomeCity,
    wishlist,
    addWishlistItem,
    updateWishlistItem,
    deleteWishlistItem,
    buyWishlistItem,
  };

  return <ClosetContext.Provider value={value}>{children}</ClosetContext.Provider>;
}

export function useCloset(): ClosetContextValue {
  const ctx = useContext(ClosetContext);
  if (!ctx) {
    throw new Error('useCloset muss innerhalb von ClosetProvider verwendet werden');
  }
  return ctx;
}
