import { withSentryConfig } from "@sentry/nextjs/config";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Lets error tracking tell the live site apart from previews and test copies (src/lib/sentry-options.ts).
  env: { NEXT_PUBLIC_SENTRY_ENVIRONMENT: process.env.VERCEL_ENV || "development" },
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
  },
  serverExternalPackages: ["exceljs", "@pdf-lib/fontkit"],
  outputFileTracingIncludes: { "/api/scores/[code]/pdf": ["./public/icon-192.png", "./assets/fonts/*.ttf"] },
  async redirects() {
    // Old links from before delegates picked their committee first.
    return [
      ...["/amendments", "/resolutions", "/schedule", "/reports"].flatMap((p) => [
        { source: p, destination: "/delegate", permanent: false },
        { source: `${p}/:rest*`, destination: "/delegate", permanent: false },
      ]),
      // The THIMUN guide now lives on the Resources page.
      { source: "/guide", destination: "/resources#thimun-guide", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};
// Adds Sentry error tracking (see src/lib/sentry-options.ts). Readable stack traces for browser errors
// need SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT at build time; without them the build skips that step.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN, deleteSourcemapsAfterUpload: true },
  telemetry: false,
  suppressOnRouterTransitionStartWarning: true, // no page-speed tracing, errors only
  bundleSizeOptimizations: { excludeDebugStatements: true, excludeTracing: true, excludeReplayIframe: true, excludeReplayShadowDom: true, excludeReplayWorker: true },
});
