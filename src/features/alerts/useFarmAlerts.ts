// The single source of truth for alerts. Both the home bell badge and the
// alerts screen read from here, so the count always matches the list.
//
// Two kinds are combined: weather risk from ForecastService (conditions that
// favour a disease before it shows), and alerts derived from the farmer's own
// scans (today's humidity, and diseases trending up on their farm).

import { useQuery } from '@tanstack/react-query';

import type { Severity } from '@/core/theme/tokens';

import { useAuth } from '@/features/auth/AuthProvider';
import { useWeather } from '@/features/enrichment/useWeather';
import { treatedRecently } from '@/features/treatments/safety';
import { getCoords } from '@/lib/location';
import { listScans, listTreatments } from '@/lib/db';
import { getServices } from '@/services/registry';

import { deriveAlerts } from './alerts';

// A crop sprayed inside this window counts as handled, so the matching risk
// warning is shown as done rather than repeating advice already acted on.
const TREATED_WINDOW_DAYS = 7;

export type FarmAlertItem =
  | {
      id: string;
      kind: 'risk';
      crop: string;
      disease: string;
      riskLevel: 'low' | 'medium' | 'high';
      messageKey: string;
      // Already sprayed for this crop recently, so the advice is not repeated
      // as though nothing had been done.
      treated: boolean;
    }
  | { id: string; kind: 'humidity'; humidity: number }
  | { id: string; kind: 'trend'; crop: string; cropKey: string; name: string; nameKey: string; cases: number };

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
      const risk = ctx
        ? await forecast.generateAlerts(coords, ctx)
        : await forecast.getAlerts();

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

      // Handled warnings sink to the bottom; they stay visible as a record,
      // but they no longer sit above things that still need doing.
      return items.sort((a, b) => Number(isTreated(a)) - Number(isTreated(b)));
    },
  });
}

export function isTreated(a: FarmAlertItem): boolean {
  return a.kind === 'risk' && a.treated;
}

// What the bell badge counts: only alerts still needing action.
export function unhandledCount(alerts: FarmAlertItem[] | undefined): number {
  return (alerts ?? []).filter((a) => !isTreated(a)).length;
}

// Risk level in the shared severity vocabulary, so the level is always spelled
// out rather than carried by colour. Defined here so the home summary and the
// alerts screen cannot drift apart.
export const RISK_SEVERITY: Record<'low' | 'medium' | 'high', Severity> = {
  high: 'high',
  medium: 'moderate',
  low: 'good',
};

type RiskAlert = Extract<FarmAlertItem, { kind: 'risk' }>;

// Weather risk still needing action, worst first. The home summary uses this to
// surface forecasting without the farmer having to go looking for it.
export function unhandledRisks(alerts: FarmAlertItem[] | undefined): RiskAlert[] {
  const order = { high: 0, medium: 1, low: 2 };
  return (alerts ?? [])
    .filter((a): a is RiskAlert => a.kind === 'risk' && !a.treated)
    .sort((a, b) => order[a.riskLevel] - order[b.riskLevel]);
}
