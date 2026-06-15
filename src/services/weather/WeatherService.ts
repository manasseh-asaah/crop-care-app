// Environment context for treatment, via Open-Meteo (free, no key).

import type { EnvironmentContext } from '../../core/types';

export interface WeatherService {
  getContext(lat: number, lon: number): Promise<EnvironmentContext>;
}
