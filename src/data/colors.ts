export interface ColorDef {
  id: string;
  label: string;
  hex: string;
}

export const COLOR_PALETTE: ColorDef[] = [
  { id: 'black', label: 'Schwarz', hex: '#1C1C1E' },
  { id: 'white', label: 'Weiß', hex: '#FFFFFF' },
  { id: 'gray', label: 'Grau', hex: '#9E9E9E' },
  { id: 'beige', label: 'Beige', hex: '#E3D5B8' },
  { id: 'brown', label: 'Braun', hex: '#795548' },
  { id: 'red', label: 'Rot', hex: '#E53935' },
  { id: 'pink', label: 'Pink', hex: '#EC407A' },
  { id: 'orange', label: 'Orange', hex: '#FB8C00' },
  { id: 'yellow', label: 'Gelb', hex: '#FDD835' },
  { id: 'green', label: 'Grün', hex: '#43A047' },
  { id: 'blue', label: 'Blau', hex: '#1E88E5' },
  { id: 'navy', label: 'Navy', hex: '#1A237E' },
  { id: 'purple', label: 'Lila', hex: '#8E24AA' },
];

export function getColorById(id: string): ColorDef | undefined {
  return COLOR_PALETTE.find((c) => c.id === id);
}
