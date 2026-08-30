// Supabase email/password auth. Guests are local (no Supabase user). Google OAuth
// is deferred. Safe no-ops when Supabase isn't configured.

import type { User } from '@supabase/supabase-js';

import type { Session } from '../../../core/types';
import { crash } from '../../../lib/crash';
import { supabase } from '../../../lib/supabase';
import { AuthError } from '../AuthError';
import type { AuthService } from '../AuthService';
import { toAuthError } from './supabaseAuthError';

const GUEST: Session = { kind: 'guest' };

// Translate the provider's failure, and keep its own wording in the crash
// reporter so a vague "unknown" on a farmer's phone is still diagnosable.
function report(e: unknown) {
  const mapped = toAuthError(e);
  crash.captureException(e, { where: 'auth', code: mapped.code });
  return mapped;
}

function toSession(user: User | undefined): Session {
  // Anonymous users exist only for opt-in data contribution; keep them "guest" in the UI.
  if (!user || user.is_anonymous) return GUEST;
  return { kind: 'authenticated', userId: user.id, email: user.email };
}

export class SupabaseAuthAdapter implements AuthService {
  async getSession(): Promise<Session> {
    if (!supabase) return GUEST;
    const { data } = await supabase.auth.getSession();
    return toSession(data.session?.user);
  }

  async continueAsGuest(): Promise<Session> {
    return GUEST;
  }

  async signUp(email: string, password: string): Promise<Session> {
    if (!supabase) throw new AuthError('not-configured');
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw report(error);
    // User created but no session: email confirmation is on and pending.
    if (data.user && !data.session) throw new AuthError('confirm-email');
    return toSession(data.session?.user);
  }

  async signIn(email: string, password: string): Promise<Session> {
    if (!supabase) throw new AuthError('not-configured');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw report(error);
    return toSession(data.user);
  }

  async signInWithGoogle(): Promise<Session> {
    throw new Error('not-implemented');
  }

  async sendOtp(email: string): Promise<void> {
    if (!supabase) throw new AuthError('not-configured');
    // Recovery only: never create an account from the reset path.
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (error) throw report(error);
  }

  async verifyOtp(email: string, token: string): Promise<Session> {
    if (!supabase) throw new AuthError('not-configured');
    const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
    if (error) throw report(error);
    return toSession(data.session?.user ?? undefined);
  }

  async updatePassword(password: string): Promise<void> {
    if (!supabase) throw new AuthError('not-configured');
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw report(error);
  }

  async signOut(): Promise<void> {
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  onChange(cb: (session: Session) => void): () => void {
    if (!supabase) return () => {};
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      cb(toSession(session?.user));
    });
    return () => data.subscription.unsubscribe();
  }
}
