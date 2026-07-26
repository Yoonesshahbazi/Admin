import * as Sentry from '@sentry/react';

let started = false;

export function initSentry(appName = 'coremega-admin') {
  if (started) return;
  started = true;
  const dsn = String(import.meta.env.VITE_SENTRY_DSN || '').trim();
  Sentry.init({
    dsn: dsn || undefined,
    enabled: Boolean(dsn),
    environment: import.meta.env.MODE || 'production',
    integrations: dsn ? [Sentry.browserTracingIntegration()] : [],
    tracesSampleRate: Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE || 0.05),
    sendDefaultPii: false,
    initialScope: { tags: { app: appName } },
  });
}

export { Sentry };
