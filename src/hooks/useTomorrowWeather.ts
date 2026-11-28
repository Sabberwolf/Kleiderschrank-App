import { useEffect, useState } from 'react';
import { fetchDailyForecast, geocodeCity, getWeatherInfo } from '../services/weather';
import type { IconName } from '../ui/Icon';
import { addDays, toISODate } from '../utils/tripUtils';

export interface TomorrowWeatherInfo {
  weatherCode: number;
  icon: IconName;
  label: string;
  maxTemp: number;
  minTemp: number;
}

export type TomorrowWeatherError = 'notfound' | 'error' | null;

export interface TomorrowWeatherState {
  weather: TomorrowWeatherInfo | null;
  loading: boolean;
  error: TomorrowWeatherError;
  /** Lädt die Vorhersage erneut (z. B. nach einem Netzwerkfehler). */
  retry: () => void;
}

export function useTomorrowWeather(homeCity: string): TomorrowWeatherState {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<TomorrowWeatherError>(null);
  const [weather, setWeather] = useState<TomorrowWeatherInfo | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      // Alte Werte sofort verwerfen, damit nie das Wetter eines anderen Ortes stehen bleibt.
      setWeather(null);
      setError(null);
      if (!homeCity.trim()) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const geo = await geocodeCity(homeCity);
        if (cancelled) return;
        if (!geo) {
          setError('notfound');
          return;
        }
        const iso = toISODate(addDays(new Date(), 1));
        const days = await fetchDailyForecast(geo.lat, geo.lon, iso, iso);
        if (cancelled) return;
        const day = days[0];
        if (!day) {
          setError('error');
          return;
        }
        const info = getWeatherInfo(day.weatherCode);
        setWeather({
          weatherCode: day.weatherCode,
          icon: info.icon,
          label: info.label,
          maxTemp: day.maxTemp,
          minTemp: day.minTemp,
        });
      } catch {
        if (!cancelled) setError('error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [homeCity, attempt]);

  return { weather, loading, error, retry: () => setAttempt((n) => n + 1) };
}
