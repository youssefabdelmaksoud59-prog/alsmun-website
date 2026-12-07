import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * A test copy of the site (a Vercel preview deployed with LOADTEST_DB_NAME) uses its own database
 * on the same server, so tests never touch live data. Never applies to the production deployment.
 */
function datasourceUrl(): string | undefined {
  const name = process.env.LOADTEST_DB_NAME;
  const url = process.env.DATABASE_URL;
  if (!name || !url || process.env.VERCEL_ENV === "production") return undefined;
  if (!/^[a-z][a-z0-9_]{2,40}$/.test(name)) throw new Error("LOADTEST_DB_NAME must be a plain database name.");
  const u = new URL(url);
  u.pathname = `/${name}`;
  return u.toString();
}

export const db = globalForPrisma.prisma ?? new PrismaClient({ datasourceUrl: datasourceUrl() });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
