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
  /** Tragetag als JJJJ-MM-TT. */
  date: string;
  itemIds: string[];
  outfitId?: string;
  /**
   * Zeitpunkt des Tragens, nicht des Eintragens (siehe `getWearTimestamp`): heute = jetzt,
   * nachgetragene Tage = 12 Uhr des Tragetags. Daran hängen "zuletzt getragen" und
   * "seit der Wäsche getragen".
   */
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
