import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/sentry-options";

Sentry.init({
  ...sentryOptions,
  // Errors only: skip the per-visit "session" pings so phones on conference Wi-Fi send nothing extra.
  integrations: (defaults) => defaults.filter((i) => i.name !== "BrowserSession"),
  // Noise from browser extensions and flaky phone connections, not bugs in the site.
  ignoreErrors: ["ResizeObserver loop", "Failed to fetch", "Load failed", "NetworkError when attempting to fetch resource"],
});
