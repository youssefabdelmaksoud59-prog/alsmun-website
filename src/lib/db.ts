import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** Load tests point a preview deployment at a separate database (LOADTEST_DB_NAME) on the same server. */
function datasourceUrl(): string | undefined {
  const name = process.env.LOADTEST_DB_NAME;
  const url = process.env.DATABASE_URL;
  if (!name || !url) return undefined;
  const u = new URL(url);
  u.pathname = `/${name}`;
  return u.toString();
}

export const db = globalForPrisma.prisma ?? new PrismaClient({ datasourceUrl: datasourceUrl() });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
