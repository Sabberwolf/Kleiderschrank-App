import type { ClothingCategory } from '../types';
import type { IconName } from '../ui/Icon';

export interface CategoryDef {
  id: ClothingCategory;
  label: string;
  icon: IconName;
}

export const CATEGORIES: CategoryDef[] = [
  { id: 'oberteil', label: 'Oberteil', icon: 'shirtOutline' },
  { id: 'hose', label: 'Hose', icon: 'pants' },
  { id: 'kleid', label: 'Kleid', icon: 'dress' },
  { id: 'rock', label: 'Rock', icon: 'skirt' },
  { id: 'jacke', label: 'Jacke', icon: 'jacket' },
  { id: 'schuhe', label: 'Schuhe', icon: 'shoe' },
  { id: 'accessoire', label: 'Accessoire', icon: 'bag' },
  { id: 'unterwaesche', label: 'Unterwäsche', icon: 'sock' },
];

export function getCategoryById(id: ClothingCategory): CategoryDef {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}
