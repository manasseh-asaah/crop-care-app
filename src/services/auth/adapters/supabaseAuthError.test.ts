// The mapping decides what a farmer is told to do next, so it is worth pinning.
// The message arm matters as much as the code arm: supabase-js has not always
// set `code`, and without the text fallback every one of these would land on
// "something went wrong".

import { describe, expect, it } from 'vitest';

import { AuthError } from '../AuthError';
import { toAuthError } from './supabaseAuthError';

describe('toAuthError', () => {
  it('passes an already-mapped error straight through', () => {
    const e = new AuthError('confirm-email');
    expect(toAuthError(e)).toBe(e);
  });

  it('maps supabase error codes', () => {
    expect(toAuthError({ code: 'user_already_exists' }).code).toBe('email-taken');
    expect(toAuthError({ code: 'weak_password' }).code).toBe('weak-password');
    expect(toAuthError({ code: 'invalid_credentials' }).code).toBe('invalid-credentials');
    expect(toAuthError({ code: 'over_request_rate_limit' }).code).toBe('too-many');
  });

  it('falls back to the message when there is no code', () => {
    expect(toAuthError({ message: 'User already registered' }).code).toBe('email-taken');
    expect(toAuthError({ message: 'Password should be at least 6 characters' }).code).toBe('weak-password');
    expect(toAuthError({ message: 'Invalid login credentials' }).code).toBe('invalid-credentials');
    expect(toAuthError({ message: 'Signups not allowed for this instance' }).code).toBe('signups-disabled');
  });

  it('recognises being offline, which is the normal case in a field', () => {
    expect(toAuthError({ name: 'AuthRetryableFetchError' }).code).toBe('offline');
    expect(toAuthError({ message: 'Network request failed' }).code).toBe('offline');
  });

  it('reads a 429 as rate limiting even with no useful message', () => {
    expect(toAuthError({ status: 429, message: '' }).code).toBe('too-many');
  });

  it('keeps the provider wording for the crash report', () => {
    expect(toAuthError({ message: 'User already registered' }).detail).toBe('User already registered');
  });

  it('falls back to unknown rather than guessing', () => {
    expect(toAuthError({ message: 'something unforeseen' }).code).toBe('unknown');
    expect(toAuthError(undefined).code).toBe('unknown');
  });
});

describe('weak passwords', () => {
  it('keeps the reasons the server gave', () => {
    const e = toAuthError({ code: 'weak_password', message: 'Password is too weak', reasons: ['characters'] });
    expect(e.code).toBe('weak-password');
    expect(e.reasons).toEqual(['characters']);
  });

  it('reads the minimum out of the server wording rather than inventing one', () => {
    // The rule lives in the project's settings; six is not this app's to assert.
    const e = toAuthError({ code: 'weak_password', message: 'Password should be at least 10 characters' });
    expect(e.minLength).toBe(10);
  });

  it('leaves the minimum unset when the server does not name one', () => {
    const e = toAuthError({ code: 'weak_password', message: 'Password is too weak', reasons: ['characters'] });
    expect(e.minLength).toBeUndefined();
  });

  it('still maps a weak password reported only as text', () => {
    const e = toAuthError({ message: 'Password should be at least 8 characters' });
    expect(e.code).toBe('weak-password');
    expect(e.minLength).toBe(8);
  });

  it('treats reasons alone as a weak password, whatever the code says', () => {
    expect(toAuthError({ reasons: ['pwned'] }).code).toBe('weak-password');
  });
});
