import { useEffect, useState } from 'react';
import { fetchDailyForecast, geocodeCity, getWeatherInfo } from '../services/weather';
import { toISODate } from '../utils/tripUtils';

export interface TomorrowWeatherInfo {
  weatherCode: number;
  icon: string;
  label: string;
  maxTemp: number;
  minTemp: number;
}

export type TomorrowWeatherError = 'notfound' | 'error' | null;

export function useTomorrowWeather(homeCity: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<TomorrowWeatherError>(null);
  const [weather, setWeather] = useState<TomorrowWeatherInfo | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!homeCity.trim()) {
        setWeather(null);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const geo = await geocodeCity(homeCity);
        if (!geo) {
          if (!cancelled) setError('notfound');
          return;
        }
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const iso = toISODate(tomorrow);
        const days = await fetchDailyForecast(geo.lat, geo.lon, iso, iso);
        const day = days[0];
        if (!day) {
          if (!cancelled) setError('error');
          return;
        }
        if (!cancelled) {
          const info = getWeatherInfo(day.weatherCode);
          setWeather({
            weatherCode: day.weatherCode,
            icon: info.icon,
            label: info.label,
            maxTemp: day.maxTemp,
            minTemp: day.minTemp,
          });
        }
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
  }, [homeCity]);

  return { weather, loading, error };
}
