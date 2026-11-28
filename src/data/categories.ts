import type { ClothingCategory } from '../types';

export interface CategoryDef {
  id: ClothingCategory;
  label: string;
  icon: string;
}

export const CATEGORIES: CategoryDef[] = [
  { id: 'oberteil', label: 'Oberteil', icon: '👕' },
  { id: 'hose', label: 'Hose', icon: '👖' },
  { id: 'kleid', label: 'Kleid', icon: '👗' },
  { id: 'rock', label: 'Rock', icon: '🥻' },
  { id: 'jacke', label: 'Jacke', icon: '🧥' },
  { id: 'schuhe', label: 'Schuhe', icon: '👟' },
  { id: 'accessoire', label: 'Accessoire', icon: '👜' },
];

export function getCategoryById(id: ClothingCategory): CategoryDef {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}
