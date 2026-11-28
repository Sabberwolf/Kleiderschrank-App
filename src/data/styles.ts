import type { ClothingStyle } from '../types';
import type { IconName } from '../ui/Icon';

export interface StyleDef {
  id: ClothingStyle;
  label: string;
  icon: IconName;
}

export const STYLES: StyleDef[] = [
  { id: 'schick', label: 'Schick', icon: 'sparklesOutline' },
  { id: 'schlicht', label: 'Schlicht', icon: 'remove' },
  { id: 'sportlich', label: 'Sportlich', icon: 'walk' },
  { id: 'elegant', label: 'Elegant', icon: 'diamond' },
];

export function getStyleById(id: ClothingStyle): StyleDef | undefined {
  return STYLES.find((s) => s.id === id);
}
