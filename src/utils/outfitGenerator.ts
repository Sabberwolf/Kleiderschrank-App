import type { ClothingItem, ClothingStyle } from '../types';

const NEUTRAL_COLOR_IDS = new Set(['black', 'white', 'gray', 'beige', 'navy', 'brown']);
const RAIN_OR_SNOW_CODES = new Set([51, 53, 55, 61, 63, 65, 71, 73, 75, 80, 81, 82, 95, 96, 99]);
const CLASHING_STYLE_PAIRS: [ClothingStyle, ClothingStyle][] = [['sportlich', 'elegant']];

export interface WeatherContext {
  maxTemp: number;
  weatherCode: number;
}

export function isRainyOrSnowyWeatherCode(code: number): boolean {
  return RAIN_OR_SNOW_CODES.has(code);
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

export function generateOutfitSuggestions(
  items: ClothingItem[],
  maxSuggestions = 8,
  weather?: WeatherContext
): OutfitSuggestion[] {
  const byCategory = (cat: string) => items.filter((i) => i.category === cat);
  const isWetWeather = weather ? RAIN_OR_SNOW_CODES.has(weather.weatherCode) : false;

  const tops = byCategory('oberteil');
  const bottoms = [...byCategory('hose'), ...byCategory('rock')];
  const dresses = byCategory('kleid');
  const jackets = byCategory('jacke');
  const shoes = byCategory('schuhe').filter(
    (s) => !isWetWeather || s.subcategory !== 'sandalen'
  );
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

  const suggestions: OutfitSuggestion[] = [];
  const jacketProbability = getJacketProbability(weather);

  for (const base of bases) {
    const shoeOptions = shoes.filter((s) => fits(base, s));
    const chosenShoes = shoeOptions.length > 0 ? [pickRandom(shoeOptions)] : [];
    const withShoes = [...base, ...chosenShoes];

    const jacketOptions = jackets.filter((j) => fits(withShoes, j));
    const includeJacket = jacketOptions.length > 0 && Math.random() < jacketProbability;
    const chosenJacket = includeJacket ? [pickRandom(jacketOptions)] : [];
    const withJacket = [...withShoes, ...chosenJacket];

    let currentItems = withJacket;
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

    const finalItems = currentItems;
    suggestions.push({
      items: finalItems,
      key: finalItems.map((i) => i.id).join('-'),
    });
  }

  return shuffle(suggestions).slice(0, maxSuggestions);
}
