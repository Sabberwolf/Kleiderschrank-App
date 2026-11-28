import type { IconName } from '../ui/Icon';
import { addDays, toISODate } from '../utils/tripUtils';
import { cleanText, isISODate, LIMITS } from '../utils/validation';

export interface GeocodeResult {
  lat: number;
  lon: number;
  displayName: string;
}

export interface DailyWeather {
  date: string;
  weatherCode: number;
  maxTemp: number;
  minTemp: number;
}

const WEATHER_CODE_INFO: Record<number, { icon: IconName; label: string }> = {
  0: { icon: 'sunny', label: 'Klar' },
  1: { icon: 'partlySunny', label: 'Überwiegend klar' },
  2: { icon: 'partlySunny', label: 'Teilweise bewölkt' },
  3: { icon: 'cloudy', label: 'Bewölkt' },
  45: { icon: 'cloudy', label: 'Nebel' },
  48: { icon: 'cloudy', label: 'Reifnebel' },
  51: { icon: 'rainy', label: 'Leichter Nieselregen' },
  53: { icon: 'rainy', label: 'Nieselregen' },
  55: { icon: 'rainy', label: 'Starker Nieselregen' },
  56: { icon: 'rainy', label: 'Gefrierender Nieselregen' },
  57: { icon: 'rainy', label: 'Starker gefrierender Nieselregen' },
  61: { icon: 'rainy', label: 'Leichter Regen' },
  63: { icon: 'rainy', label: 'Regen' },
  65: { icon: 'rainy', label: 'Starker Regen' },
  66: { icon: 'rainy', label: 'Gefrierender Regen' },
  67: { icon: 'rainy', label: 'Starker gefrierender Regen' },
  71: { icon: 'snow', label: 'Leichter Schneefall' },
  73: { icon: 'snow', label: 'Schneefall' },
  75: { icon: 'snow', label: 'Starker Schneefall' },
  77: { icon: 'snow', label: 'Schneegriesel' },
  80: { icon: 'rainy', label: 'Regenschauer' },
  81: { icon: 'rainy', label: 'Regenschauer' },
  82: { icon: 'thunderstorm', label: 'Heftige Regenschauer' },
  85: { icon: 'snow', label: 'Schneeschauer' },
  86: { icon: 'snow', label: 'Starke Schneeschauer' },
  95: { icon: 'thunderstorm', label: 'Gewitter' },
  96: { icon: 'thunderstorm', label: 'Gewitter mit Hagel' },
  99: { icon: 'thunderstorm', label: 'Starkes Gewitter mit Hagel' },
};

export function getWeatherInfo(code: number): { icon: IconName; label: string } {
  return WEATHER_CODE_INFO[code] ?? { icon: 'cloudy', label: 'Unbekannt' };
}

/** Open-Meteo liefert Vorhersagen für heute plus 15 weitere Tage. */
const MAX_FORECAST_DAYS = 15;
const REQUEST_TIMEOUT_MS = 10_000;
const FORECAST_CACHE_MS = 30 * 60 * 1000;
const MAX_CACHE_ENTRIES = 50;

/**
 * Schneidet einen Reisezeitraum auf den Bereich zu, für den es eine Vorhersage gibt.
 * Gibt `null` zurück, wenn die Reise komplett außerhalb liegt (vorbei oder zu weit entfernt).
 */
export function getForecastWindow(
  startDate: string,
  endDate: string,
  now: Date = new Date()
): { start: string; end: string } | null {
  const today = toISODate(now);
  const lastForecastDay = toISODate(addDays(now, MAX_FORECAST_DAYS));
  const start = startDate > today ? startDate : today;
  const end = endDate < lastForecastDay ? endDate : lastForecastDay;
  return start <= end ? { start, end } : null;
}

async function fetchJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Anfrage fehlgeschlagen (${response.status})`);
    }
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

function rememberInCache<T>(cache: Map<string, T>, key: string, value: T): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

const geocodeCache = new Map<string, Promise<GeocodeResult | null>>();

export function geocodeCity(name: string): Promise<GeocodeResult | null> {
  const query = cleanText(name, LIMITS.city);
  if (!query) return Promise.resolve(null);
  const cacheKey = query.toLowerCase();
  const cached = geocodeCache.get(cacheKey);
  if (cached) return cached;

  const request = (async (): Promise<GeocodeResult | null> => {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      query
    )}&count=1&language=de`;
    const data = (await fetchJson(url)) as { results?: unknown };
    const result = Array.isArray(data?.results) ? data.results[0] : undefined;
    if (typeof result !== 'object' || result === null) return null;
    const { latitude, longitude, name: place, country } = result as Record<string, unknown>;
    // Koordinaten fließen in die nächste Anfrage ein – deshalb streng prüfen.
    if (!isFiniteNumber(latitude) || !isFiniteNumber(longitude)) return null;
    if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
    return {
      lat: latitude,
      lon: longitude,
      displayName: [cleanText(place, LIMITS.city), cleanText(country, LIMITS.city)]
        .filter(Boolean)
        .join(', '),
    };
  })();

  rememberInCache(geocodeCache, cacheKey, request);
  // Fehlgeschlagene Anfragen nicht cachen, damit ein erneuter Versuch möglich bleibt.
  request.catch(() => geocodeCache.delete(cacheKey));
  return request;
}

const forecastCache = new Map<string, { at: number; request: Promise<DailyWeather[]> }>();

export function fetchDailyForecast(
  lat: number,
  lon: number,
  startDate: string,
  endDate: string
): Promise<DailyWeather[]> {
  if (!isFiniteNumber(lat) || !isFiniteNumber(lon) || !isISODate(startDate) || !isISODate(endDate)) {
    return Promise.reject(new Error('Ungültige Parameter für die Wettervorhersage'));
  }
  const cacheKey = `${lat.toFixed(3)},${lon.toFixed(3)},${startDate},${endDate}`;
  const cached = forecastCache.get(cacheKey);
  if (cached && Date.now() - cached.at < FORECAST_CACHE_MS) return cached.request;

  const request = (async (): Promise<DailyWeather[]> => {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto` +
      `&start_date=${startDate}&end_date=${endDate}`;
    const data = (await fetchJson(url)) as { daily?: Record<string, unknown> };
    const daily = data?.daily;
    const dates = Array.isArray(daily?.time) ? daily.time : [];
    const codes = Array.isArray(daily?.weather_code) ? daily.weather_code : [];
    const maxTemps = Array.isArray(daily?.temperature_2m_max) ? daily.temperature_2m_max : [];
    const minTemps = Array.isArray(daily?.temperature_2m_min) ? daily.temperature_2m_min : [];

    const days: DailyWeather[] = [];
    for (let i = 0; i < dates.length && days.length <= MAX_FORECAST_DAYS; i++) {
      const date = dates[i];
      const weatherCode = codes[i];
      const maxTemp = maxTemps[i];
      const minTemp = minTemps[i];
      // Tage ohne vollständige Werte auslassen, statt "0°" anzuzeigen.
      if (
        !isISODate(date) ||
        !isFiniteNumber(weatherCode) ||
        !isFiniteNumber(maxTemp) ||
        !isFiniteNumber(minTemp)
      ) {
        continue;
      }
      days.push({
        date,
        weatherCode,
        maxTemp: Math.round(maxTemp),
        minTemp: Math.round(minTemp),
      });
    }
    return days;
  })();

  rememberInCache(forecastCache, cacheKey, { at: Date.now(), request });
  request.catch(() => forecastCache.delete(cacheKey));
  return request;
}
