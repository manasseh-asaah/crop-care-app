// The single source of truth for alerts. Both the home bell badge and the
// alerts screen read from here, so the count always matches the list.
//
// Two kinds are combined: weather risk from ForecastService (conditions that
// favour a disease before it shows), and alerts derived from the farmer's own
// scans (today's humidity, and diseases trending up on their farm).

import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/AuthProvider';
import { useWeather } from '@/features/enrichment/useWeather';
import { treatedRecently } from '@/features/treatments/safety';
import { getCoords } from '@/lib/location';
import { listScans, listTreatments } from '@/lib/db';
import { getServices } from '@/services/registry';

import { deriveAlerts } from './alerts';
import { sortAlerts, type FarmAlertItem } from './farmAlerts';

// A crop sprayed inside this window counts as handled, so the matching risk
// warning is shown as done rather than repeating advice already acted on.
const TREATED_WINDOW_DAYS = 7;

export type { FarmAlertItem } from './farmAlerts';
export { isTreated, RISK_SEVERITY, unhandledRisks, unreadCount } from './farmAlerts';

export function useFarmAlerts() {
  const { session } = useAuth();
  const owner = session.userId ?? 'guest';
  const weather = useWeather();
  const ctx = weather.data;

  return useQuery<FarmAlertItem[]>({
    queryKey: ['farmAlerts', owner, weather.dataUpdatedAt],
    // Wait for the weather attempt to settle either way; an offline farmer
    // still gets the cached risk alerts plus their own scan trends.
    enabled: !weather.isLoading,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const [scans, treatments] = await Promise.all([listScans(owner), listTreatments(owner)]);

      const coords =
        ctx?.latitude != null && ctx?.longitude != null
          ? { latitude: ctx.latitude, longitude: ctx.longitude }
          : await getCoords();

      const forecast = getServices().forecast;
      const risk = ctx ? await forecast.generateAlerts(coords, ctx) : await forecast.getAlerts();

      const items: FarmAlertItem[] = risk.map((r) => ({
        id: r.id,
        kind: 'risk',
        crop: r.crop,
        disease: r.disease,
        riskLevel: r.riskLevel,
        messageKey: r.messageKey,
        treated: treatedRecently(treatments, r.crop, TREATED_WINDOW_DAYS),
      }));

      for (const a of deriveAlerts(scans, ctx)) {
        if (a.kind === 'humidity') {
          items.push({ id: 'humidity', kind: 'humidity', humidity: a.humidity });
        } else {
          items.push({
            id: `trend-${a.crop}-${a.name}`,
            kind: 'trend',
            crop: a.crop,
            cropKey: a.cropKey,
            name: a.name,
            nameKey: a.nameKey,
            cases: a.cases,
          });
        }
      }

      return sortAlerts(items);
    },
  });
}
