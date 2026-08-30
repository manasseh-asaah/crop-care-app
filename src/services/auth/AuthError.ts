// Why an auth attempt failed, in the app's own vocabulary.
//
// A single "Something went wrong" for every failure is unhelpful to the farmer
// — "that email already has an account" and "you are offline" need completely
// different responses from them — and it makes a bug report impossible to act
// on. Adapters translate their provider's errors into these codes; screens map
// codes to sentences and never see a Supabase error shape.

export type AuthErrorCode =
  | 'not-configured'
  | 'confirm-email'
  | 'email-taken'
  | 'invalid-credentials'
  | 'weak-password'
  | 'invalid-email'
  | 'signups-disabled'
  | 'too-many'
  | 'offline'
  | 'unknown';

/**
 * Why a password was rejected. The rules live in the project's settings, not in
 * this app, so the app must never state one of its own: a minimum length is not
 * the same requirement as needing a symbol, and telling someone to lengthen a
 * password that was already long enough sends them in circles.
 */
export type WeakPasswordReason = 'length' | 'characters' | 'pwned';

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  /** The provider's own wording, kept for crash reports — never shown as-is. */
  readonly detail?: string;
  /** Set for 'weak-password': which rules the password actually broke. */
  readonly reasons?: WeakPasswordReason[];
  /** The minimum the server asked for, when it says so in the message. */
  readonly minLength?: number;

  constructor(
    code: AuthErrorCode,
    detail?: string,
    extra?: { reasons?: WeakPasswordReason[]; minLength?: number },
  ) {
    super(code);
    this.name = 'AuthError';
    this.code = code;
    this.detail = detail;
    this.reasons = extra?.reasons;
    this.minLength = extra?.minLength;
  }
}

export function isAuthError(e: unknown): e is AuthError {
  return e instanceof AuthError;
}
