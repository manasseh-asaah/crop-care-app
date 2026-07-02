// Session state for the app. A single auth listener keeps the session in sync;
// sign-in/up deterministically migrate local guest scans into the account.

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import type { Session } from '@/core/types';
import { reassignGuestScans, setActiveOwner } from '@/lib/db';
import { getServices } from '@/services/registry';

interface AuthContextValue {
  session: Session;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  sendOtp: (email: string) => Promise<void>;
  verifyOtp: (email: string, token: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ kind: 'guest' });

  useEffect(() => {
    const auth = getServices().auth;
    let active = true;
    function apply(s: Session) {
      setSession(s);
      setActiveOwner(s.userId ?? 'guest');
    }
    auth.getSession().then((s) => {
      if (active) apply(s);
    });
    const unsubscribe = auth.onChange(apply);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function afterSignIn(s: Session, event: string) {
    if (s.userId) {
      setActiveOwner(s.userId);
      await reassignGuestScans(s.userId); // claim local guest scans for this account
    }
    getServices().analytics.track(event);
    getServices().sync.migrateGuestData().catch(() => {});
  }

  const value: AuthContextValue = {
    session,
    signIn: async (email, password) => {
      const s = await getServices().auth.signIn(email, password);
      await afterSignIn(s, 'signed_in');
    },
    signUp: async (email, password) => {
      const s = await getServices().auth.signUp(email, password);
      await afterSignIn(s, 'signed_up');
    },
    signOut: async () => {
      await getServices().auth.signOut();
      setActiveOwner('guest');
      getServices().analytics.track('signed_out');
    },
    sendOtp: (email) => getServices().auth.sendOtp(email),
    verifyOtp: async (email, token) => {
      const s = await getServices().auth.verifyOtp(email, token);
      await afterSignIn(s, 'signed_in');
    },
    updatePassword: (password) => getServices().auth.updatePassword(password),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
