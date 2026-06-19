// Free-tier entitlements. Nothing currently shipping is gated; the premium
// features are placeholders. Server-verified premium replaces this later.

import type { EntitlementService, Feature } from '../EntitlementService';

// Features unlocked on the free tier. Decide free vs premium here as features ship.
const FREE_FEATURES: Feature[] = [];

export class LocalFreeTierAdapter implements EntitlementService {
  async isPremium(): Promise<boolean> {
    return false;
  }

  async can(feature: Feature): Promise<boolean> {
    return FREE_FEATURES.includes(feature);
  }
}
