"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import "./globals.css";

// Shown only if the whole page frame fails (for example the database is unreachable).
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    if (!error.digest) Sentry.captureException(error);
  }, [error]);
  return (
    <html lang="en">
      <body>
        <div className="container-page flex flex-col items-center py-24 text-center">
          <h1 className="text-2xl font-bold">Something went wrong</h1>
          <p className="mt-2 max-w-md text-slate-600">Please try again. If it keeps happening, tell the secretariat.</p>
          <div className="mt-6 flex gap-3">
            <button type="button" className="btn-primary" onClick={() => reset()}>Try again</button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- the router may be broken here */}
            <a href="/" className="btn-outline">Home</a>
          </div>
        </div>
      </body>
    </html>
  );
}
