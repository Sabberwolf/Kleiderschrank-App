import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ClothingItem, Outfit, Trip, WearLogEntry, WishlistItem } from '../types';

const ITEMS_KEY = '@lara_closet_items';
const OUTFITS_KEY = '@lara_closet_outfits';
const TRIPS_KEY = '@lara_closet_trips';
const WEAR_LOG_KEY = '@lara_closet_wear_log';
const HOME_CITY_KEY = '@lara_closet_home_city';
const WISHLIST_KEY = '@lara_closet_wishlist';

export async function loadItems(): Promise<ClothingItem[]> {
  const raw = await AsyncStorage.getItem(ITEMS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveItems(items: ClothingItem[]): Promise<void> {
  await AsyncStorage.setItem(ITEMS_KEY, JSON.stringify(items));
}

export async function loadOutfits(): Promise<Outfit[]> {
  const raw = await AsyncStorage.getItem(OUTFITS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveOutfits(outfits: Outfit[]): Promise<void> {
  await AsyncStorage.setItem(OUTFITS_KEY, JSON.stringify(outfits));
}

export async function loadTrips(): Promise<Trip[]> {
  const raw = await AsyncStorage.getItem(TRIPS_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveTrips(trips: Trip[]): Promise<void> {
  await AsyncStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
}

export async function loadWearLog(): Promise<WearLogEntry[]> {
  const raw = await AsyncStorage.getItem(WEAR_LOG_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveWearLog(entries: WearLogEntry[]): Promise<void> {
  await AsyncStorage.setItem(WEAR_LOG_KEY, JSON.stringify(entries));
}

export async function loadHomeCity(): Promise<string> {
  const raw = await AsyncStorage.getItem(HOME_CITY_KEY);
  return raw ?? '';
}

export async function saveHomeCity(city: string): Promise<void> {
  await AsyncStorage.setItem(HOME_CITY_KEY, city);
}

export async function loadWishlist(): Promise<WishlistItem[]> {
  const raw = await AsyncStorage.getItem(WISHLIST_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveWishlist(items: WishlistItem[]): Promise<void> {
  await AsyncStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
}
