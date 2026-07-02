// Identity port. Guests are first-class; sign-in upgrades a guest session.

import type { Session } from '../../core/types';

export interface AuthService {
  getSession(): Promise<Session>;
  continueAsGuest(): Promise<Session>;
  signUp(email: string, password: string): Promise<Session>;
  signIn(email: string, password: string): Promise<Session>;
  signInWithGoogle(): Promise<Session>;
  signOut(): Promise<void>;
  /** Email a one-time sign-in code (password recovery without deep links). */
  sendOtp(email: string): Promise<void>;
  /** Exchange the emailed code for a session. */
  verifyOtp(email: string, token: string): Promise<Session>;
  /** Set a new password for the signed-in user. */
  updatePassword(password: string): Promise<void>;
  /** Subscribe to session changes; returns an unsubscribe fn. */
  onChange(cb: (session: Session) => void): () => void;
}
