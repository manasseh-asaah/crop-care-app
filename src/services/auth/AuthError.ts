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

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  /** The provider's own wording, kept for crash reports — never shown as-is. */
  readonly detail?: string;

  constructor(code: AuthErrorCode, detail?: string) {
    super(code);
    this.name = 'AuthError';
    this.code = code;
    this.detail = detail;
  }
}

export function isAuthError(e: unknown): e is AuthError {
  return e instanceof AuthError;
}
