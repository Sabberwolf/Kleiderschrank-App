// Erzeugt src/ui/icons/ionicons.generated.ts aus den SVG-Quellen des Ionicons-Pakets.
// Aufruf: npm run icons
// Neues Icon: unten in ICONS eintragen (App-Name -> Ionicons-Dateiname) und Skript ausführen.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svgDir = join(root, 'node_modules', 'ionicons', 'dist', 'svg');

const ICONS = {
  add: 'add',
  airplane: 'airplane',
  airplaneOutline: 'airplane-outline',
  alert: 'alert-circle-outline',
  archive: 'archive-outline',
  bag: 'bag-handle-outline',
  basket: 'basket',
  basketOutline: 'basket-outline',
  bookmark: 'bookmark',
  bookmarkOutline: 'bookmark-outline',
  calendar: 'calendar-outline',
  camera: 'camera-outline',
  cart: 'cart-outline',
  check: 'checkmark',
  checkCircle: 'checkmark-circle',
  checkDone: 'checkmark-done',
  chevronForward: 'chevron-forward',
  close: 'close',
  closeCircle: 'close-circle',
  cloudy: 'cloudy',
  contrast: 'contrast-outline',
  cut: 'cut-outline',
  diamond: 'diamond-outline',
  ellipse: 'ellipse-outline',
  filter: 'options-outline',
  flower: 'flower-outline',
  folderOpen: 'folder-open-outline',
  hand: 'hand-left-outline',
  heart: 'heart',
  heartOutline: 'heart-outline',
  help: 'help-circle-outline',
  images: 'images-outline',
  info: 'information-circle-outline',
  leaf: 'leaf-outline',
  link: 'link-outline',
  list: 'list-outline',
  location: 'location-outline',
  lock: 'lock-closed-outline',
  moon: 'moon-outline',
  more: 'ellipsis-horizontal',
  navigate: 'navigate-circle-outline',
  notifications: 'notifications-outline',
  open: 'open-outline',
  partlySunny: 'partly-sunny',
  pencil: 'pencil',
  phone: 'phone-portrait-outline',
  rainy: 'rainy',
  refresh: 'refresh',
  remove: 'remove',
  removeCircle: 'remove-circle-outline',
  search: 'search',
  server: 'server-outline',
  share: 'share-outline',
  settings: 'settings-outline',
  shield: 'shield-checkmark-outline',
  shirt: 'shirt',
  shirtOutline: 'shirt-outline',
  shuffle: 'shuffle',
  snow: 'snow',
  sort: 'swap-vertical',
  sparkles: 'sparkles',
  sparklesOutline: 'sparkles-outline',
  star: 'star',
  starOutline: 'star-outline',
  stats: 'stats-chart',
  suitcase: 'briefcase-outline',
  sunny: 'sunny',
  sunnyOutline: 'sunny-outline',
  thunderstorm: 'thunderstorm',
  time: 'time-outline',
  trash: 'trash-outline',
  undo: 'arrow-undo',
  walk: 'walk-outline',
  warning: 'warning-outline',
  water: 'water',
};

const GEOMETRY = ['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'points'];
const TAGS = new Set(['path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon']);

function parse(file) {
  const svg = readFileSync(join(svgDir, `${file}.svg`), 'utf8');
  const shapes = [];
  for (const [, tag, rawAttrs] of svg.matchAll(/<(\w+)((?:\s+[\w:-]+="[^"]*")*)\s*\/?>/g)) {
    if (tag === 'svg') continue;
    if (!TAGS.has(tag)) throw new Error(`${file}: Element <${tag}> wird nicht unterstützt`);
    const attrs = Object.fromEntries([...rawAttrs.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
    const shape = { t: tag, a: {} };
    for (const key of GEOMETRY) {
      if (attrs[key] === undefined) continue;
      shape.a[key] = key === 'd' || key === 'points' ? attrs[key] : Number(attrs[key]);
    }
    const stroked = attrs.stroke !== undefined && attrs.stroke !== 'none';
    // Ohne fill-Attribut füllt SVG schwarz - das entspricht hier der Symbolfarbe.
    if (attrs.fill !== 'none') shape.f = 1;
    if (stroked) {
      shape.s = 1;
      const width = parseFloat(attrs['stroke-width'] ?? '32');
      if (width !== 32) shape.w = width;
      if (attrs['stroke-linecap'] && attrs['stroke-linecap'] !== 'butt') shape.c = attrs['stroke-linecap'];
      if (attrs['stroke-linejoin'] && attrs['stroke-linejoin'] !== 'miter') shape.j = attrs['stroke-linejoin'];
    }
    shapes.push(shape);
  }
  if (shapes.length === 0) throw new Error(`${file}: keine Formen gefunden`);
  return shapes;
}

const lines = Object.entries(ICONS).map(([name, file]) => `  ${name}: ${JSON.stringify(parse(file))},`);
const output = `// AUTOMATISCH ERZEUGT von scripts/generate-icons.mjs - nicht von Hand bearbeiten.
//
// Die Symbolformen stammen aus Ionicons (https://ionic.io/ionicons), MIT License,
// Copyright (c) 2015-present Ionic (http://ionic.io/).
import type { IconShape } from './types';

export const IONICONS = {
${lines.join('\n')}
} satisfies Record<string, IconShape[]>;
`;
writeFileSync(join(root, 'src', 'ui', 'icons', 'ionicons.generated.ts'), output);
console.log(`${lines.length} Icons geschrieben.`);
