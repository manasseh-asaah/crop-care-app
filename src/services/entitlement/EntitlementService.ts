// Premium-gating seam. No premium features yet; entitlements verified server-side later.

export type Feature =
  | 'full-plant-scan'
  | 'multi-disease'
  | 'cloud-diagnosis'
  | 'unlimited-history';

export interface EntitlementService {
  can(feature: Feature): Promise<boolean>;
  isPremium(): Promise<boolean>;
}
