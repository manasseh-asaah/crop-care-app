import { Accelerometer } from 'expo-sensors';
import { useEffect, useRef, useState } from 'react';

// Coaching hints surfaced over the camera. Only steadiness is computed in Expo Go;
// blur/brightness/distance arrive later as a dev-build adapter (frame processor).
export type QualityHint = 'ok' | 'hold-steady';

// Live steadiness via the accelerometer: spikes in frame-to-frame motion => not steady.
export function useSteadiness(threshold = 0.045): boolean {
  const [steady, setSteady] = useState(true);
  const last = useRef<{ x: number; y: number; z: number } | null>(null);

  useEffect(() => {
    Accelerometer.setUpdateInterval(120);
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const prev = last.current;
      last.current = { x, y, z };
      if (!prev) return;
      const delta = Math.abs(x - prev.x) + Math.abs(y - prev.y) + Math.abs(z - prev.z);
      setSteady(delta < threshold);
    });
    return () => sub.remove();
  }, [threshold]);

  return steady;
}
