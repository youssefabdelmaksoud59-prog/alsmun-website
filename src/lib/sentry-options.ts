// Error tracking (Sentry). Errors are only sent from the live site, and only once a DSN is set:
// add NEXT_PUBLIC_SENTRY_DSN in Vercel (Settings > Environment Variables, Production), then redeploy.
// The DSN is not a secret; Sentry puts it in every page by design.
// No tracing, replays or personal data: just errors, so the free plan's monthly quota lasts.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
// SENTRY_ENVIRONMENT is fixed at build time in next.config.mjs (production, preview or development).
const environment = process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || "development";

export const sentryOptions = {
  dsn,
  enabled: Boolean(dsn) && environment === "production",
  environment,
  sendDefaultPii: false,
  tracesSampleRate: 0,
};
