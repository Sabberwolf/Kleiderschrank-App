import type { ClothingStyle } from '../types';

export interface StyleDef {
  id: ClothingStyle;
  label: string;
  icon: string;
}

export const STYLES: StyleDef[] = [
  { id: 'schick', label: 'Schick', icon: '💫' },
  { id: 'schlicht', label: 'Schlicht', icon: '⚪' },
  { id: 'sportlich', label: 'Sportlich', icon: '🏃' },
  { id: 'elegant', label: 'Elegant', icon: '💎' },
];

export function getStyleById(id: ClothingStyle): StyleDef | undefined {
  return STYLES.find((s) => s.id === id);
}
