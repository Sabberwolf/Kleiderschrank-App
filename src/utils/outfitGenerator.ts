import type { ClothingItem, ClothingStyle } from '../types';

const NEUTRAL_COLOR_IDS = new Set(['black', 'white', 'gray', 'beige', 'navy', 'brown']);
const RAIN_OR_SNOW_CODES = new Set([
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99,
]);
const CLASHING_STYLE_PAIRS: [ClothingStyle, ClothingStyle][] = [['sportlich', 'elegant']];

/** Teile, die bei Kälte bzw. Hitze nicht vorgeschlagen werden. */
const WARM_WEATHER_ONLY = new Set(['shorts', 'sandalen', 'sommerkleid', 'top', 'minirock']);
const COLD_WEATHER_ONLY = new Set(['daunenjacke', 'mantel', 'pullover', 'hoodie', 'stiefel', 'schal', 'muetze']);
const COLD_BELOW = 12;
const HOT_FROM = 24;

export interface WeatherContext {
  maxTemp: number;
  weatherCode: number;
}

export function isRainyOrSnowyWeatherCode(code: number): boolean {
  return RAIN_OR_SNOW_CODES.has(code);
}

function suitsWeather(item: ClothingItem, weather?: WeatherContext): boolean {
  if (!weather || !item.subcategory) return true;
  if (weather.maxTemp < COLD_BELOW && WARM_WEATHER_ONLY.has(item.subcategory)) return false;
  if (weather.maxTemp >= HOT_FROM && COLD_WEATHER_ONLY.has(item.subcategory)) return false;
  if (RAIN_OR_SNOW_CODES.has(weather.weatherCode) && item.subcategory === 'sandalen') return false;
  return true;
}

function harmonize(colorSets: string[][]): boolean {
  const nonNeutral = new Set<string>();
  for (const colors of colorSets) {
    for (const c of colors) {
      if (!NEUTRAL_COLOR_IDS.has(c)) nonNeutral.add(c);
    }
  }
  return nonNeutral.size <= 2;
}

function stylesCompatible(styleSets: ClothingStyle[][]): boolean {
  const present = new Set<ClothingStyle>();
  for (const styles of styleSets) {
    for (const s of styles) present.add(s);
  }
  return !CLASHING_STYLE_PAIRS.some(([a, b]) => present.has(a) && present.has(b));
}

function fits(items: ClothingItem[], candidate: ClothingItem): boolean {
  return (
    harmonize([...items.map((i) => i.colorIds), candidate.colorIds]) &&
    stylesCompatible([...items.map((i) => i.styles), candidate.styles])
  );
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getJacketProbability(weather?: WeatherContext): number {
  if (!weather) return 0.6;
  if (weather.maxTemp < 12) return 1;
  if (weather.maxTemp < 18) return 0.8;
  if (weather.maxTemp >= 22) return 0.1;
  return 0.5;
}

export interface OutfitSuggestion {
  items: ClothingItem[];
  key: string;
}

/** Reihenfolge-unabhängiger Schlüssel für eine Kombination von Kleidungsstücken. */
export function outfitSignature(itemIds: string[]): string {
  return [...itemIds].sort().join('|');
}

export function generateOutfitSuggestions(
  items: ClothingItem[],
  maxSuggestions = 8,
  weather?: WeatherContext
): OutfitSuggestion[] {
  const suitable = items.filter((item) => suitsWeather(item, weather));
  const byCategory = (cat: string) => suitable.filter((i) => i.category === cat);

  const tops = byCategory('oberteil');
  const bottoms = [...byCategory('hose'), ...byCategory('rock')];
  const dresses = byCategory('kleid');
  const jackets = byCategory('jacke');
  const shoes = byCategory('schuhe');
  const accessories = byCategory('accessoire');

  const bases: ClothingItem[][] = [];

  for (const top of tops) {
    for (const bottom of bottoms) {
      if (fits([top], bottom)) {
        bases.push([top, bottom]);
      }
    }
  }
  for (const dress of dresses) {
    bases.push([dress]);
  }

  const jacketProbability = getJacketProbability(weather);

  // Erst mischen und kürzen, dann ausstatten: So wird nur für die tatsächlich gezeigten
  // Vorschläge gerechnet – auch bei sehr großen Kleiderschränken.
  return shuffle(bases)
    .slice(0, maxSuggestions)
    .map((base) => {
      const shoeOptions = shoes.filter((s) => fits(base, s));
      const chosenShoes = shoeOptions.length > 0 ? [pickRandom(shoeOptions)] : [];
      const withShoes = [...base, ...chosenShoes];

      const jacketOptions = jackets.filter((j) => fits(withShoes, j));
      const includeJacket = jacketOptions.length > 0 && Math.random() < jacketProbability;
      let currentItems = includeJacket ? [...withShoes, pickRandom(jacketOptions)] : withShoes;

      const usedAccessoryTypes = new Set<string>();
      const accessoryCount = Math.random() > 0.5 ? 2 : Math.random() > 0.25 ? 1 : 0;
      for (let i = 0; i < accessoryCount; i++) {
        const options = accessories.filter(
          (a) => !usedAccessoryTypes.has(a.subcategory ?? a.category) && fits(currentItems, a)
        );
        if (options.length === 0) break;
        const chosen = pickRandom(options);
        currentItems = [...currentItems, chosen];
        usedAccessoryTypes.add(chosen.subcategory ?? chosen.category);
      }

      return {
        items: currentItems,
        key: outfitSignature(currentItems.map((i) => i.id)),
      };
    });
}
