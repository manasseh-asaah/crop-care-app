// Pluggable crash reporter. Sentry activates itself when a DSN is configured;
// otherwise a safe console logger runs and the rest of the app only ever depends
// on this interface, never on a provider SDK.

import * as Sentry from '@sentry/react-native';

import { config } from '../core/config';

export interface CrashReporter {
  captureException(error: unknown, context?: Record<string, unknown>): void;
  captureMessage(message: string): void;
}

const consoleReporter: CrashReporter = {
  captureException(error) {
    if (__DEV__) console.error('[crash]', error);
  },
  captureMessage(message) {
    if (__DEV__) console.warn('[crash]', message);
  },
};

const sentryReporter: CrashReporter = {
  captureException(error, context) {
    Sentry.captureException(error, context ? { extra: context } : undefined);
  },
  captureMessage(message) {
    Sentry.captureMessage(message);
  },
};

let active: CrashReporter = consoleReporter;

if (config.sentryDsn) {
  Sentry.init({ dsn: config.sentryDsn, enableAutoSessionTracking: true });
  active = sentryReporter;
}

export function setCrashReporter(reporter: CrashReporter): void {
  active = reporter;
}

export const crash: CrashReporter = {
  captureException: (error, context) => active.captureException(error, context),
  captureMessage: (message) => active.captureMessage(message),
};
