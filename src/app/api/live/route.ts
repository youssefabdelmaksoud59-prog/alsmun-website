import { liveVersion } from "@/lib/live";

export const dynamic = "force-dynamic";

/** How long Vercel's CDN may answer from its cache. Every open page asks this, so the server
 *  only does the work about once per committee per window, however many people are watching. */
const CDN_SECONDS = 5;

/** GET /api/live?c=GA → { v } for that committee; no c → the whole conference (secretariat). */
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("c");
  if (code !== null && (code.length === 0 || code.length > 20)) return Response.json({ v: null }, { status: 400 });
  try {
    const v = await liveVersion(code);
    return Response.json(
      { v },
      {
        status: v ? 200 : 404,
        headers: {
          // Browsers always ask again; the CDN shares one answer for a few seconds.
          "Cache-Control": "no-cache",
          "CDN-Cache-Control": `public, max-age=${CDN_SECONDS}`,
          "Vercel-CDN-Cache-Control": `public, max-age=${CDN_SECONDS}`,
        },
      },
    );
  } catch {
    return Response.json({ v: null }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
