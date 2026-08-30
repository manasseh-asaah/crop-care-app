// The alert shape and the pure selectors over it. Kept apart from the hook so
// the rules can be tested: the hook reaches react-query and the database, and
// pulling those into a test drags in react-native, which the test runner cannot
// parse.

import type { Severity } from '@/core/theme/tokens';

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

export function isTreated(a: FarmAlertItem): boolean {
  return a.kind === 'risk' && a.treated;
}

// What the bell badge counts: alerts the farmer has not looked at yet.
//
// A bell with a number on it means "there is something new", everywhere a
// farmer has ever seen one, so reading the list has to clear it. What still
// needs *doing* is a different question, and the home screen answers it with a
// risk banner that stays until the crop is actually sprayed.
export function unreadCount(alerts: FarmAlertItem[] | undefined, seenIds: string[]): number {
  const seen = new Set(seenIds);
  return (alerts ?? []).filter((a) => !isTreated(a) && !seen.has(a.id)).length;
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

// Handled warnings sink to the bottom; they stay visible as a record, but they
// no longer sit above things that still need doing.
export function sortAlerts(items: FarmAlertItem[]): FarmAlertItem[] {
  return [...items].sort((a, b) => Number(isTreated(a)) - Number(isTreated(b)));
}
