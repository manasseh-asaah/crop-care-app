// Which sentences a rejected password earns.
//
// The strength rules live in the backend project's settings, not in this app,
// so the only honest source for them is the rejection itself. Stating a rule of
// our own is how a password rejected for lacking a symbol got told it was too
// short, sending the farmer round in circles lengthening something that was
// already long enough.
//
// Returned as keys rather than sentences, so the choice is testable without a
// translator and the screen stays the only thing that knows about i18n.

import type { AuthError } from './AuthError';

export interface MessagePart {
  key: string;
  params?: { count: number };
}

export function passwordMessageKeys(e: AuthError): MessagePart[] {
  const reasons = e.reasons ?? [];
  const tooShort: MessagePart = e.minLength
    ? { key: 'auth.passwordTooShort', params: { count: e.minLength } }
    : { key: 'auth.passwordTooShortUnknown' };

  if (reasons.length === 0) {
    return [e.minLength ? tooShort : { key: 'auth.weakPassword' }];
  }

  const parts: MessagePart[] = [];
  if (reasons.includes('length')) parts.push(tooShort);
  if (reasons.includes('characters')) parts.push({ key: 'auth.passwordNeedsVariety' });
  if (reasons.includes('pwned')) parts.push({ key: 'auth.passwordBreached' });
  return parts;
}
