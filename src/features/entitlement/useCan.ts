// Premium-gate helper. `useCan('cloud-diagnosis')` → boolean, so future gates are
// one line. Returns false until resolved.

import { useEffect, useState } from 'react';

import type { Feature } from '@/services/entitlement/EntitlementService';
import { getServices } from '@/services/registry';

export function useCan(feature: Feature): boolean {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    let active = true;
    getServices()
      .entitlement.can(feature)
      .then((v) => {
        if (active) setAllowed(v);
      });
    return () => {
      active = false;
    };
  }, [feature]);
  return allowed;
}
