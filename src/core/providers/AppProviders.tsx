// App providers + one-time init (i18n, services, query client) and language sync.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { I18nextProvider } from 'react-i18next';

import { AuthProvider } from '../../features/auth/AuthProvider';
import { getServices, initServices } from '../../services/registry';
import i18n, { initI18n } from '../i18n';
import { useAppStore } from '../store/appStore';
import { ErrorBoundary } from '../ui/ErrorBoundary';

initI18n();
initServices();

const queryClient = new QueryClient();

export function AppProviders({ children }: { children: ReactNode }) {
  const language = useAppStore((s) => s.language);
  const firstLangRun = useRef(true);

  // Store is the single source of truth for language; keep i18next in sync
  // (applies the persisted choice after hydration; unknown locales fall back to en).
  useEffect(() => {
    if (i18n.language !== language) i18n.changeLanguage(language);
    if (firstLangRun.current) {
      firstLangRun.current = false;
      return;
    }
    getServices().analytics.track('language_changed', { language });
  }, [language]);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <ErrorBoundary>
          <AuthProvider>{children}</AuthProvider>
        </ErrorBoundary>
      </I18nextProvider>
    </QueryClientProvider>
  );
}
