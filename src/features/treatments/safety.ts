// Harvest and re-entry safety, derived from what the farmer logged.
//
// The waiting periods are never guessed. They come off the product label the
// farmer read, and this file only counts them down. A treatment logged without
// a period is treated as unknown, not as safe: the app says it cannot tell
// rather than implying the crop is clear.

import type { Treatment } from '@/core/types';

const DAY_MS = 86400000;
const HOUR_MS = 3600000;

export type SafetyState = 'safe' | 'waiting' | 'unknown';

export interface CropSafety {
  crop: string;
  state: SafetyState;
  // Whole days remaining before harvest is safe. 0 when already safe.
  daysToHarvest: number;
  // The treatment driving the wait, i.e. the one that clears last.
  blocking?: Treatment;
}

function ceilDiv(ms: number, unit: number): number {
  return Math.max(0, Math.ceil(ms / unit));
}

// When this treatment's pre-harvest interval clears, or null if the label
// period was not recorded.
export function harvestSafeAt(t: Treatment): Date | null {
  if (t.preHarvestDays == null) return null;
  return new Date(new Date(t.appliedAt).getTime() + t.preHarvestDays * DAY_MS);
}

// When it is safe to walk back into the field, or null if not recorded.
export function reEntrySafeAt(t: Treatment): Date | null {
  if (t.reEntryHours == null) return null;
  return new Date(new Date(t.appliedAt).getTime() + t.reEntryHours * HOUR_MS);
}

// Hours until it is safe to re-enter the field. 0 once clear, null if unknown.
export function hoursToReEntry(t: Treatment, now: Date = new Date()): number | null {
  const at = reEntrySafeAt(t);
  if (!at) return null;
  return ceilDiv(at.getTime() - now.getTime(), HOUR_MS);
}

// Harvest safety per crop, worst case wins: one treatment still inside its
// interval holds the whole crop back, whatever else has cleared.
export function cropSafety(treatments: Treatment[], now: Date = new Date()): CropSafety[] {
  const byCrop = new Map<string, Treatment[]>();
  for (const t of treatments) {
    const list = byCrop.get(t.crop);
    if (list) list.push(t);
    else byCrop.set(t.crop, [t]);
  }

  const out: CropSafety[] = [];
  for (const [crop, list] of byCrop) {
    let blocking: Treatment | undefined;
    let latest = 0;
    let sawUnknown = false;

    for (const t of list) {
      const at = harvestSafeAt(t);
      if (!at) {
        // Only an application recent enough to plausibly still matter counts as
        // unknown; an undated old spray should not warn forever.
        if (now.getTime() - new Date(t.appliedAt).getTime() < 30 * DAY_MS) sawUnknown = true;
        continue;
      }
      if (at.getTime() > now.getTime() && at.getTime() > latest) {
        latest = at.getTime();
        blocking = t;
      }
    }

    if (blocking) {
      out.push({
        crop,
        state: 'waiting',
        daysToHarvest: ceilDiv(latest - now.getTime(), DAY_MS),
        blocking,
      });
    } else if (sawUnknown) {
      out.push({ crop, state: 'unknown', daysToHarvest: 0 });
    } else {
      out.push({ crop, state: 'safe', daysToHarvest: 0 });
    }
  }

  return out.sort((a, b) => b.daysToHarvest - a.daysToHarvest);
}

// Crops still inside a pre-harvest interval, soonest to clear last.
export function waitingCrops(treatments: Treatment[], now: Date = new Date()): CropSafety[] {
  return cropSafety(treatments, now).filter((s) => s.state === 'waiting');
}

// Has this crop been treated recently enough that a risk warning would just be
// nagging? Used to mark forecast alerts as already handled.
export function treatedRecently(
  treatments: Treatment[],
  crop: string,
  withinDays: number,
  now: Date = new Date(),
): boolean {
  const cutoff = now.getTime() - withinDays * DAY_MS;
  return treatments.some(
    (t) =>
      t.crop.toLowerCase() === crop.toLowerCase() &&
      new Date(t.appliedAt).getTime() >= cutoff &&
      new Date(t.appliedAt).getTime() <= now.getTime(),
  );
}
