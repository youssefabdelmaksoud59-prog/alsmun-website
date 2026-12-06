import "server-only";
import { db } from "./db";

/**
 * Wrong access codes per network address, kept in the database so the limit holds across every
 * Vercel server instance (an in-memory counter resets on each one). Everyone at the venue shares
 * one Wi-Fi address, so there is room for plenty of typos.
 */
export const WRONG_CODE_WINDOW_MS = 15 * 60 * 1000;
export const MAX_WRONG_CODES = 40;

const keyFor = (ip: string) => `code:${ip}`;

export async function tooManyWrongCodes(ip: string): Promise<boolean> {
  const since = new Date(Date.now() - WRONG_CODE_WINDOW_MS);
  const count = await db.failedCodeAttempt.count({ where: { key: keyFor(ip), createdAt: { gte: since } } });
  return count >= MAX_WRONG_CODES;
}

export async function recordWrongCode(ip: string) {
  await db.failedCodeAttempt.create({ data: { key: keyFor(ip) } });
  // Keep the table small: drop attempts older than a day now and then.
  if (Math.random() < 0.05) {
    await db.failedCodeAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } } });
  }
}
