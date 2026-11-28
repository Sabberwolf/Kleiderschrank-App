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

const WEATHER_CODE_INFO: Record<number, { icon: string; label: string }> = {
  0: { icon: '☀️', label: 'Klar' },
  1: { icon: '🌤️', label: 'Überwiegend klar' },
  2: { icon: '⛅', label: 'Teilweise bewölkt' },
  3: { icon: '☁️', label: 'Bewölkt' },
  45: { icon: '🌫️', label: 'Nebel' },
  48: { icon: '🌫️', label: 'Reifnebel' },
  51: { icon: '🌦️', label: 'Leichter Nieselregen' },
  53: { icon: '🌦️', label: 'Nieselregen' },
  55: { icon: '🌧️', label: 'Starker Nieselregen' },
  61: { icon: '🌧️', label: 'Leichter Regen' },
  63: { icon: '🌧️', label: 'Regen' },
  65: { icon: '🌧️', label: 'Starker Regen' },
  71: { icon: '🌨️', label: 'Leichter Schneefall' },
  73: { icon: '🌨️', label: 'Schneefall' },
  75: { icon: '❄️', label: 'Starker Schneefall' },
  80: { icon: '🌦️', label: 'Regenschauer' },
  81: { icon: '🌧️', label: 'Regenschauer' },
  82: { icon: '⛈️', label: 'Heftige Regenschauer' },
  95: { icon: '⛈️', label: 'Gewitter' },
  96: { icon: '⛈️', label: 'Gewitter mit Hagel' },
  99: { icon: '⛈️', label: 'Starkes Gewitter mit Hagel' },
};

export function getWeatherInfo(code: number): { icon: string; label: string } {
  return WEATHER_CODE_INFO[code] ?? { icon: '🌡️', label: 'Unbekannt' };
}

const MAX_FORECAST_DAYS = 15;

export function isWithinForecastRange(startDate: string): boolean {
  const start = new Date(`${startDate}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((start.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays >= -1 && diffDays <= MAX_FORECAST_DAYS;
}

export async function geocodeCity(name: string): Promise<GeocodeResult | null> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    name
  )}&count=1&language=de`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Geocoding fehlgeschlagen (${response.status})`);
  }
  const data = await response.json();
  const result = data.results?.[0];
  if (!result) return null;
  return {
    lat: result.latitude,
    lon: result.longitude,
    displayName: [result.name, result.country].filter(Boolean).join(', '),
  };
}

export async function fetchDailyForecast(
  lat: number,
  lon: number,
  startDate: string,
  endDate: string
): Promise<DailyWeather[]> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto` +
    `&start_date=${startDate}&end_date=${endDate}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Wettervorhersage fehlgeschlagen (${response.status})`);
  }
  const data = await response.json();
  const dates: string[] = data.daily?.time ?? [];
  return dates.map((date, i) => ({
    date,
    weatherCode: data.daily.weather_code[i],
    maxTemp: Math.round(data.daily.temperature_2m_max[i]),
    minTemp: Math.round(data.daily.temperature_2m_min[i]),
  }));
}
