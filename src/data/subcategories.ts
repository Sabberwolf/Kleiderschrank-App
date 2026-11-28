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
};

export function getSubcategories(category: ClothingCategory): SubcategoryDef[] {
  return SUBCATEGORIES[category] ?? [];
}

export function getSubcategoryLabel(
  category: ClothingCategory,
  subcategoryId: string | undefined
): string | undefined {
  if (!subcategoryId) return undefined;
  return SUBCATEGORIES[category]?.find((s) => s.id === subcategoryId)?.label;
}
