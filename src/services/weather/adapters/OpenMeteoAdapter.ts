// Live weather via Open-Meteo (free, no API key). Maps the WMO weather code to a
// small condition set and derives a rough Ghana season from the month.

import type { EnvironmentContext, WeatherCondition } from '../../../core/types';
import type { WeatherService } from '../WeatherService';

interface OpenMeteoCurrent {
  temperature_2m: number;
  apparent_temperature: number;
  relative_humidity_2m: number;
  wind_speed_10m: number;
  weather_code: number;
}

function conditionFor(code: number): WeatherCondition {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'partlyCloudy';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if (code >= 61 && code <= 67) return 'rain';
  if (code >= 80 && code <= 82) return 'showers';
  if (code >= 95) return 'thunderstorm';
  return 'unknown';
}

function seasonFor(date = new Date()): 'dry' | 'rainy' {
  const m = date.getMonth() + 1;
  // Ghana's major + minor rainy seasons fall roughly Apr–Jul and Sep–Oct.
  return (m >= 4 && m <= 7) || m === 9 || m === 10 ? 'rainy' : 'dry';
}

export class OpenMeteoAdapter implements WeatherService {
  async getContext(lat: number, lon: number): Promise<EnvironmentContext> {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
      `&wind_speed_unit=kmh`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`weather request failed (${res.status})`);
    const json = (await res.json()) as { current?: OpenMeteoCurrent };
    const cur = json.current;
    const conditionKey = conditionFor(cur?.weather_code ?? -1);

    return {
      latitude: lat,
      longitude: lon,
      season: seasonFor(),
      conditionKey,
      weatherSummary: conditionKey,
      temperatureC: cur ? Math.round(cur.temperature_2m) : undefined,
      feelsLikeC: cur ? Math.round(cur.apparent_temperature) : undefined,
      humidity: cur ? Math.round(cur.relative_humidity_2m) : undefined,
      windKph: cur ? Math.round(cur.wind_speed_10m) : undefined,
    };
  }
}
