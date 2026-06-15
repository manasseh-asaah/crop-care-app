// Identity port. Guests are first-class; sign-in upgrades a guest session.

import type { Session } from '../../core/types';

export interface AuthService {
  getSession(): Promise<Session>;
  continueAsGuest(): Promise<Session>;
  signUp(email: string, password: string): Promise<Session>;
  signIn(email: string, password: string): Promise<Session>;
  signInWithGoogle(): Promise<Session>;
  signOut(): Promise<void>;
  /** Subscribe to session changes; returns an unsubscribe fn. */
  onChange(cb: (session: Session) => void): () => void;
}
