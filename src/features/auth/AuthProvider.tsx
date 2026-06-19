// Session state for the app. A single auth listener keeps the session in sync;
// sign-in/up deterministically migrate local guest scans into the account.

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import type { Session } from '@/core/types';
import { getServices } from '@/services/registry';

interface AuthContextValue {
  session: Session;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ kind: 'guest' });

  useEffect(() => {
    const auth = getServices().auth;
    let active = true;
    auth.getSession().then((s) => {
      if (active) setSession(s);
    });
    const unsubscribe = auth.onChange((s) => setSession(s));
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const value: AuthContextValue = {
    session,
    signIn: async (email, password) => {
      await getServices().auth.signIn(email, password);
      getServices().analytics.track('signed_in');
      getServices().sync.migrateGuestData().catch(() => {});
    },
    signUp: async (email, password) => {
      await getServices().auth.signUp(email, password);
      getServices().analytics.track('signed_up');
      getServices().sync.migrateGuestData().catch(() => {});
    },
    signOut: async () => {
      await getServices().auth.signOut();
      getServices().analytics.track('signed_out');
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
