// Device coordinates with a graceful fallback. Falls back to the configured
// default location when permission is denied or location is unavailable.

import * as Location from 'expo-location';

import { config } from '@/core/config';

export interface Coords {
  latitude: number;
  longitude: number;
}

export async function getCoords(): Promise<Coords> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return config.defaultLocation;
    const pos =
      (await Location.getLastKnownPositionAsync()) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
    if (!pos) return config.defaultLocation;
    return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
  } catch {
    return config.defaultLocation;
  }
}
