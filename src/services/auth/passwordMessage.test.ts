// A password rejected for needing a symbol must not be told it is too short.
// That was the bug: the app asserted a six-character rule it does not own.

import { describe, expect, it } from 'vitest';

import { AuthError } from '@/services/auth/AuthError';

import { passwordMessageKeys } from '@/services/auth/passwordMessage';

const keys = (e: AuthError) => passwordMessageKeys(e).map((p) => p.key);

describe('passwordMessageKeys', () => {
  it('says only what was wrong when the rule was character variety', () => {
    const e = new AuthError('weak-password', 'weak', { reasons: ['characters'] });
    expect(keys(e)).toEqual(['auth.passwordNeedsVariety']);
  });

  it('names the real minimum when the password was too short', () => {
    const e = new AuthError('weak-password', 'weak', { reasons: ['length'], minLength: 10 });
    expect(passwordMessageKeys(e)).toEqual([{ key: 'auth.passwordTooShort', params: { count: 10 } }]);
  });

  it('reports every broken rule, not just the first', () => {
    const e = new AuthError('weak-password', 'weak', { reasons: ['length', 'characters'], minLength: 8 });
    expect(keys(e)).toEqual(['auth.passwordTooShort', 'auth.passwordNeedsVariety']);
  });

  it('does not claim a length when the server never gave one', () => {
    const e = new AuthError('weak-password', 'weak', { reasons: ['length'] });
    expect(keys(e)).toEqual(['auth.passwordTooShortUnknown']);
  });

  it('warns about a breached password in its own words', () => {
    const e = new AuthError('weak-password', 'weak', { reasons: ['pwned'] });
    expect(keys(e)).toEqual(['auth.passwordBreached']);
  });

  it('falls back to a rule-free sentence when nothing was explained', () => {
    expect(keys(new AuthError('weak-password'))).toEqual(['auth.weakPassword']);
  });
});
