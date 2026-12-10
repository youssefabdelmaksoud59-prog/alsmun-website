import "server-only";
import { createHash } from "node:crypto";
import { db } from "./db";

/**
 * A short fingerprint of everything a committee's pages show (or, with no committee, everything the
 * secretariat overview shows). It changes whenever a row is added, edited or removed, or a scheduled
 * crisis update becomes due, so open pages know to reload their data. One small query, no page render.
 */
export async function liveVersion(committeeCode: string | null): Promise<string | null> {
  const rows: { v: string | null; found: boolean }[] = committeeCode
    ? await db.$queryRaw`
        WITH c AS (SELECT id FROM "Committee" WHERE code = ${committeeCode})
        SELECT EXISTS (SELECT 1 FROM c) AS found, concat_ws('|',
          (SELECT count(*) || ':' || coalesce(max("updatedAt")::text, '') FROM "Amendment" WHERE "committeeId" IN (SELECT id FROM c)),
          (SELECT count(*) || ':' || coalesce(max("updatedAt")::text, '') FROM "Resolution" WHERE "committeeId" IN (SELECT id FROM c)),
          (SELECT count(*) || ':' || coalesce(max("createdAt")::text, '') FROM "ScoreEvent" WHERE "committeeId" IN (SELECT id FROM c)),
          (SELECT count(*) || ':' || coalesce(max(r."updatedAt")::text, '') FROM "AttendanceRecord" r JOIN "AttendanceSession" s ON s.id = r."sessionId" WHERE s."committeeId" IN (SELECT id FROM c)),
          (SELECT count(*) FROM "AttendanceSession" WHERE "committeeId" IN (SELECT id FROM c)),
          (SELECT count(*) || ':' || coalesce(max("createdAt")::text, '') FROM "Delegation" WHERE "committeeId" IN (SELECT id FROM c)),
          (SELECT count(*) || ':' || coalesce(max("createdAt")::text, '') || ':' || count(*) FILTER (WHERE "publishAt" <= now()) FROM "CrisisUpdate" WHERE "committeeId" IN (SELECT id FROM c)),
          (SELECT count(*) || ':' || coalesce(max("createdAt")::text, '') || ':' || coalesce(max("resolvedAt")::text, '') || ':' || count(*) FILTER (WHERE status = 'OPEN') FROM "Issue" WHERE "committeeId" IN (SELECT id FROM c)),
          (SELECT count(*) || ':' || coalesce(max("createdAt")::text, '') FROM "ChairReport" WHERE "committeeId" IN (SELECT id FROM c)),
          (SELECT count(*) || ':' || coalesce(max("createdAt")::text, '') FROM "ScheduleItem" WHERE "committeeId" IS NULL OR "committeeId" IN (SELECT id FROM c)),
          (SELECT count(*) || ':' || coalesce(max("createdAt")::text, '') FROM "Announcement"),
          (SELECT md5(coalesce(name, '') || description || topics) FROM "Committee" WHERE id IN (SELECT id FROM c))
        ) AS v`
    : await db.$queryRaw`
        SELECT true AS found, concat_ws('|',
          (SELECT count(*) || ':' || coalesce(max("updatedAt")::text, '') FROM "Amendment"),
          (SELECT count(*) || ':' || coalesce(max("updatedAt")::text, '') FROM "Resolution"),
          (SELECT count(*) || ':' || coalesce(max("createdAt")::text, '') FROM "ScoreEvent"),
          (SELECT count(*) || ':' || coalesce(max("updatedAt")::text, '') FROM "AttendanceRecord"),
          (SELECT count(*) || ':' || coalesce(max("createdAt")::text, '') FROM "Delegation"),
          (SELECT count(*) || ':' || coalesce(max("createdAt")::text, '') || ':' || count(*) FILTER (WHERE "publishAt" <= now()) FROM "CrisisUpdate"),
          (SELECT count(*) || ':' || coalesce(max("createdAt")::text, '') || ':' || coalesce(max("resolvedAt")::text, '') || ':' || count(*) FILTER (WHERE status = 'OPEN') FROM "Issue"),
          (SELECT count(*) || ':' || coalesce(max("createdAt")::text, '') FROM "ChairReport"),
          (SELECT count(*) || ':' || coalesce(max("createdAt")::text, '') FROM "ScheduleItem"),
          (SELECT count(*) || ':' || coalesce(max("createdAt")::text, '') FROM "Announcement")
        ) AS v`;
  const row = rows[0];
  if (!row?.found || row.v == null) return null;
  return createHash("sha1").update(row.v).digest("base64url").slice(0, 16);
}
