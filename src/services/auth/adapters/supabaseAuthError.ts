// Supabase's failures, mapped to the app's auth vocabulary.
//
// Matching is by error code where supabase-js gives one, and by message text
// where it does not. The text arm is deliberately loose: these strings have
// changed between releases, and falling back to 'unknown' would put the app
// right back to a single unhelpful message.

import { AuthError, type AuthErrorCode } from '../AuthError';

interface SupabaseAuthErrorish {
  code?: string;
  status?: number;
  message?: string;
  name?: string;
}

const BY_CODE: Record<string, AuthErrorCode> = {
  user_already_exists: 'email-taken',
  email_exists: 'email-taken',
  weak_password: 'weak-password',
  email_address_invalid: 'invalid-email',
  validation_failed: 'invalid-email',
  invalid_credentials: 'invalid-credentials',
  signup_disabled: 'signups-disabled',
  email_provider_disabled: 'signups-disabled',
  over_request_rate_limit: 'too-many',
  over_email_send_rate_limit: 'too-many',
};

export function toAuthError(e: unknown): AuthError {
  if (e instanceof AuthError) return e;

  const err = (e ?? {}) as SupabaseAuthErrorish;
  const detail = err.message;
  const text = (detail ?? '').toLowerCase();

  if (err.code && BY_CODE[err.code]) return new AuthError(BY_CODE[err.code], detail);

  // No connection at all. supabase-js surfaces this as a retryable fetch error.
  if (err.name === 'AuthRetryableFetchError' || text.includes('network request failed') || text.includes('fetch failed')) {
    return new AuthError('offline', detail);
  }
  if (err.status === 429 || text.includes('rate limit') || text.includes('too many')) {
    return new AuthError('too-many', detail);
  }
  if (text.includes('already registered') || text.includes('already exists') || text.includes('already been registered')) {
    return new AuthError('email-taken', detail);
  }
  if (text.includes('password') && (text.includes('short') || text.includes('least') || text.includes('weak'))) {
    return new AuthError('weak-password', detail);
  }
  if (text.includes('invalid login') || text.includes('invalid credentials')) {
    return new AuthError('invalid-credentials', detail);
  }
  if (text.includes('signups not allowed') || text.includes('signup is disabled') || text.includes('disabled')) {
    return new AuthError('signups-disabled', detail);
  }
  if (text.includes('invalid') && text.includes('email')) {
    return new AuthError('invalid-email', detail);
  }
  return new AuthError('unknown', detail);
}
