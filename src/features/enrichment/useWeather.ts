// Shared weather context (location + Open-Meteo), cached so home and the result
// screen reuse the same fetch.

import { useQuery } from '@tanstack/react-query';

import type { EnvironmentContext } from '@/core/types';
import { getCoords } from '@/lib/location';
import { getServices } from '@/services/registry';

export function useWeather() {
  return useQuery<EnvironmentContext>({
    queryKey: ['weather'],
    queryFn: async () => {
      const { latitude, longitude } = await getCoords();
      return getServices().weather.getContext(latitude, longitude);
    },
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: 1,
  });
}
