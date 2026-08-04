import { useEffect, useState } from 'react';
import * as Location from 'expo-location';

interface LocationCoords {
  latitude: number;
  longitude: number;
}

// Default to Kumasi, Ghana (KNUST)
const DEFAULT_LOCATION: LocationCoords = {
  latitude: 6.68,
  longitude: -1.62,
};

export function useLocation(): LocationCoords | null {
  const [location, setLocation] = useState<LocationCoords | null>(DEFAULT_LOCATION);

  useEffect(() => {
    let active = true;

    async function getLocation() {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setLocation(DEFAULT_LOCATION);
          return;
        }

        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        if (active) {
          setLocation({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          });
        }
      } catch (error) {
        console.error('Error getting location:', error);
        if (active) {
          setLocation(DEFAULT_LOCATION);
        }
      }
    }

    getLocation();

    return () => {
      active = false;
    };
  }, []);

  return location;
}
