import type { IconShape } from './types';

/**
 * Eigene Symbole für Kleidungsarten, für die es im Ionicons-Set kein Gegenstück gibt.
 * Gleiches Raster (512) und gleiche Konturstärke, damit sie sich nahtlos einfügen.
 */
function outline(...paths: string[]): IconShape[] {
  return paths.map((d) => ({ t: 'path', a: { d }, s: 1, c: 'round', j: 'round' }));
}

export const CUSTOM_ICONS = {
  pants: outline(
    'M144 56h224l32 392h-104L256 208l-40 240H112z',
    'M140 120h232'
  ),
  skirt: outline('M176 80h160v56H176z', 'M176 136L88 432h336l-88-296'),
  dress: outline(
    'M200 48v64c0 40-24 56-24 96L96 448h320l-80-240c0-40-24-56-24-96V48',
    'M200 104c16 32 96 32 112 0',
    'M176 208h160'
  ),
  jacket: outline(
    'M184 56L88 104 56 320l72 16 16-128v240h224V208l16 128 72-16-32-216-96-48',
    'M184 56l72 104 72-104',
    'M256 160v288'
  ),
  shoe: outline(
    'M56 384V216c0-18 14-32 32-32h56c22 0 40 12 50 30l34 58c18 30 66 46 122 54 62 9 106 28 106 58z',
    'M48 384h416v24c0 18-14 32-32 32H80c-18 0-32-14-32-32z',
    'M232 256l-28 26M270 290l-28 26'
  ),
  sock: outline(
    'M192 48h128v196l80 96c28 34 18 84-22 104-36 18-80 8-106-22L208 340c-10-12-16-28-16-44z',
    'M192 120h128'
  ),
} satisfies Record<string, IconShape[]>;
