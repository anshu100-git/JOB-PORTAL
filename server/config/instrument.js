import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  integrations: [
        Sentry.mongooseIntegration(),
    ],

    tracesSampleRate: 0.1,
});

