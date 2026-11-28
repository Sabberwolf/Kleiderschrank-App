import type { ClothingCategory } from '../types';

export interface SubcategoryDef {
  id: string;
  label: string;
}

export const SUBCATEGORIES: Record<ClothingCategory, SubcategoryDef[]> = {
  oberteil: [
    { id: 't-shirt', label: 'T-Shirt' },
    { id: 'top', label: 'Top' },
    { id: 'bluse', label: 'Bluse' },
    { id: 'longsleeve', label: 'Longsleeve' },
    { id: 'pullover', label: 'Pullover' },
    { id: 'hoodie', label: 'Hoodie' },
  ],
  hose: [
    { id: 'jeans', label: 'Jeans' },
    { id: 'stoffhose', label: 'Stoffhose' },
    { id: 'leggings', label: 'Leggings' },
    { id: 'jogginghose', label: 'Jogginghose' },
    { id: 'shorts', label: 'Shorts' },
  ],
  kleid: [
    { id: 'sommerkleid', label: 'Sommerkleid' },
    { id: 'minikleid', label: 'Minikleid' },
    { id: 'maxikleid', label: 'Maxikleid' },
    { id: 'abendkleid', label: 'Abendkleid' },
  ],
  rock: [
    { id: 'minirock', label: 'Minirock' },
    { id: 'midirock', label: 'Midirock' },
    { id: 'maxirock', label: 'Maxirock' },
  ],
  jacke: [
    { id: 'jeansjacke', label: 'Jeansjacke' },
    { id: 'strickjacke', label: 'Strickjacke' },
    { id: 'blazer', label: 'Blazer' },
    { id: 'mantel', label: 'Mantel' },
    { id: 'daunenjacke', label: 'Daunenjacke' },
  ],
  schuhe: [
    { id: 'sneaker', label: 'Sneaker' },
    { id: 'ballerinas', label: 'Ballerinas' },
    { id: 'high-heels', label: 'High Heels' },
    { id: 'stiefel', label: 'Stiefel' },
    { id: 'sandalen', label: 'Sandalen' },
  ],
  accessoire: [
    { id: 'ringe', label: 'Ringe' },
    { id: 'ohrringe', label: 'Ohrringe' },
    { id: 'ketten', label: 'Ketten' },
    { id: 'armbaender', label: 'Armbänder' },
    { id: 'guertel', label: 'Gürtel' },
    { id: 'schal', label: 'Schal' },
    { id: 'muetze', label: 'Mütze' },
    { id: 'tasche', label: 'Tasche' },
    { id: 'sonnenbrille', label: 'Sonnenbrille' },
  ],
  unterwaesche: [
    { id: 'socken', label: 'Socken' },
    { id: 'strumpfhose', label: 'Strumpfhose' },
    { id: 'slip', label: 'Slip' },
    { id: 'bh', label: 'BH' },
    { id: 'boxershorts', label: 'Boxershorts' },
    { id: 'unterhemd', label: 'Unterhemd' },
    { id: 'schlafanzug', label: 'Schlafanzug' },
    { id: 'bademode', label: 'Bademode' },
  ],
};

/**
 * Eigene Arten ("Sport-BH", "Regenjacke" …) brauchen keine eigene Verwaltung: Die Bezeichnung
 * steckt direkt in der ID. Eine eigene Art existiert, solange mindestens ein Teil sie trägt.
 */
const CUSTOM_PREFIX = 'custom:';
export const CUSTOM_SUBCATEGORY_MAX_LENGTH = 24;

export function isCustomSubcategory(id: string | undefined): boolean {
  return (
    typeof id === 'string' &&
    id.startsWith(CUSTOM_PREFIX) &&
    id.length > CUSTOM_PREFIX.length &&
    id.length <= CUSTOM_PREFIX.length + CUSTOM_SUBCATEGORY_MAX_LENGTH
  );
}

/**
 * Macht aus einer frei eingegebenen Bezeichnung eine Art-ID. Entspricht die Eingabe einer
 * vorhandenen Art der Kategorie, wird deren ID geliefert, damit keine Dubletten entstehen.
 */
export function toSubcategoryId(category: ClothingCategory, input: string): string | undefined {
  const label = input
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, CUSTOM_SUBCATEGORY_MAX_LENGTH)
    .trim();
  if (!label) return undefined;
  const builtIn = SUBCATEGORIES[category].find(
    (s) => s.label.toLowerCase() === label.toLowerCase()
  );
  return builtIn ? builtIn.id : `${CUSTOM_PREFIX}${label}`;
}

export function getSubcategories(category: ClothingCategory): SubcategoryDef[] {
  return SUBCATEGORIES[category] ?? [];
}

/** Vorgegebene Arten plus alle eigenen, die Teile dieser Kategorie aktuell verwenden. */
export function getSubcategoriesInUse(
  category: ClothingCategory,
  items: { category: ClothingCategory; subcategory?: string }[],
  alsoInclude?: string
): SubcategoryDef[] {
  const customIds = new Set<string>();
  for (const item of items) {
    if (item.category === category && isCustomSubcategory(item.subcategory)) {
      customIds.add(item.subcategory as string);
    }
  }
  if (isCustomSubcategory(alsoInclude)) customIds.add(alsoInclude as string);
  const custom = [...customIds]
    .map((id) => ({ id, label: id.slice(CUSTOM_PREFIX.length) }))
    .sort((a, b) => a.label.localeCompare(b.label, 'de'));
  return [...getSubcategories(category), ...custom];
}

export function isKnownSubcategory(category: ClothingCategory, id: unknown): id is string {
  if (typeof id !== 'string') return false;
  return isCustomSubcategory(id) || SUBCATEGORIES[category].some((s) => s.id === id);
}

export function getSubcategoryLabel(
  category: ClothingCategory,
  subcategoryId: string | undefined
): string | undefined {
  if (!subcategoryId) return undefined;
  if (isCustomSubcategory(subcategoryId)) return subcategoryId.slice(CUSTOM_PREFIX.length);
  return SUBCATEGORIES[category]?.find((s) => s.id === subcategoryId)?.label;
}
