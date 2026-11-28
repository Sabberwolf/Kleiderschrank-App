export type ClothingCategory =
  | 'oberteil'
  | 'hose'
  | 'kleid'
  | 'rock'
  | 'jacke'
  | 'schuhe'
  | 'accessoire'
  | 'unterwaesche';

export type ClothingStyle = 'schick' | 'schlicht' | 'sportlich' | 'elegant';

export interface ClothingItem {
  id: string;
  name: string;
  imageUri: string;
  category: ClothingCategory;
  subcategory?: string;
  colorIds: string[];
  styles: ClothingStyle[];
  size?: string;
  inLaundry: boolean;
  lastWashedAt?: number;
  createdAt: number;
}

export interface Outfit {
  id: string;
  name?: string;
  itemIds: string[];
  isFavorite: boolean;
  createdAt: number;
}

export type NewClothingItem = Omit<ClothingItem, 'id' | 'createdAt'>;

export interface Trip {
  id: string;
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  outfitIds: string[];
  /** Einzelne Teile auf der Packliste, zusätzlich zu den Teilen der geplanten Outfits. */
  packItemIds: string[];
  /** Teile der Packliste, die bereits im Koffer liegen (abgehakt). */
  packedItemIds: string[];
  packReminderNotificationId?: string;
  createdAt: number;
}

export type NewTrip = Pick<Trip, 'name' | 'destination' | 'startDate' | 'endDate' | 'outfitIds'>;

export interface WearLogEntry {
  id: string;
  date: string;
  itemIds: string[];
  outfitId?: string;
  createdAt: number;
}

export interface WishlistItem {
  id: string;
  name: string;
  imageUri: string;
  price?: number;
  link?: string;
  category?: ClothingCategory;
  notes?: string;
  createdAt: number;
}

export type NewWishlistItem = Omit<WishlistItem, 'id' | 'createdAt'>;
