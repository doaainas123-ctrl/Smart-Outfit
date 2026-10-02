/**
 * useWeather — today's temperature at the user's location.
 *
 * Asks the browser for the location, then calls the free Open-Meteo API
 * (no key needed). The result is cached for 30 minutes in sessionStorage.
 * If the user blocks location or the request fails, status is 'hidden' and
 * the weather simply does not appear.
 *
 * @returns {{status: 'loading'|'ok'|'hidden', temp?: number, code?: number, season?: string}}
 */
import { useEffect, useState } from 'react';
import { seasonFromWeather } from '../services/insights.js';

const KEY = 'smartOutfit.weather';
const MAX_AGE = 30 * 60 * 1000;

function cached() {
  try {
    const value = JSON.parse(sessionStorage.getItem(KEY));
    return value && Date.now() - value.at < MAX_AGE ? value : null;
  } catch { return null; }
}

export function useWeather() {
  const [weather, setWeather] = useState(() => {
    const value = cached();
    return value ? { status: 'ok', ...value, season: seasonFromWeather(value.temp) } : { status: 'loading' };
  });

  useEffect(() => {
    if (weather.status !== 'loading') return undefined;
    if (!navigator.geolocation) { setWeather({ status: 'hidden' }); return undefined; }
    let alive = true;
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude.toFixed(2)}`
            + `&longitude=${coords.longitude.toFixed(2)}&current=temperature_2m,weather_code`;
          const response = await fetch(url);
          if (!response.ok) throw new Error('weather');
          const { current } = await response.json();
          const value = { at: Date.now(), temp: Math.round(current.temperature_2m), code: current.weather_code };
          sessionStorage.setItem(KEY, JSON.stringify(value));
          if (alive) setWeather({ status: 'ok', ...value, season: seasonFromWeather(value.temp) });
        } catch {
          if (alive) setWeather({ status: 'hidden' });
        }
      },
      () => alive && setWeather({ status: 'hidden' }),   // location blocked -> hide weather
      { timeout: 8000, maximumAge: MAX_AGE }
    );
    return () => { alive = false; };
  }, [weather.status]);

  return weather;
}