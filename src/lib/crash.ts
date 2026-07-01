// Pluggable crash reporter. Defaults to a safe console logger; a real reporter
// (e.g. Sentry) is installed once at startup via setCrashReporter, so the rest of
// the app only ever depends on this interface, never on a provider SDK.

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

let active: CrashReporter = consoleReporter;

export function setCrashReporter(reporter: CrashReporter): void {
  active = reporter;
}

export const crash: CrashReporter = {
  captureException: (error, context) => active.captureException(error, context),
  captureMessage: (message) => active.captureMessage(message),
};
