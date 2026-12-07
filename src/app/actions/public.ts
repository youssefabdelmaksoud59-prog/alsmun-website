"use server";

import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { trackingCode, resolutionRef, amendmentRef } from "@/lib/codes";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { fieldErrors, str, type FormState } from "@/lib/form";
import { splitClauses } from "@/lib/thimun";

type Submitted = { code: string; reference: string };

async function resolveDelegation(committeeId: string, delegationId: string, delegationName: string) {
  if (delegationId) {
    const d = await db.delegation.findFirst({ where: { id: delegationId, committeeId } });
    return d;
  }
  const name = delegationName.trim().replace(/\s+/g, " ");
  if (!name) return null;
  const existing = await db.delegation.findFirst({ where: { committeeId, name: { equals: name, mode: "insensitive" } } });
  if (existing) return existing;
  // Free-text delegation is only allowed while the chairs haven't added a roster yet.
  // Names other delegates typed don't count as a roster, so the first delegate never locks out the rest.
  const roster = await db.delegation.count({ where: { committeeId, selfAdded: false } });
  if (roster > 0) return null;
  try {
    return await db.delegation.create({ data: { committeeId, name, selfAdded: true } });
  } catch (e) {
    // Two delegates of the same delegation submitting at once.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return db.delegation.findFirst({ where: { committeeId, name: { equals: name, mode: "insensitive" } } });
    }
    throw e;
  }
}

/**
 * Venues put every delegate behind one Wi-Fi address, so the per-address limit is generous and the
 * tighter limit is per delegation.
 */
function submissionAllowed(ip: string, committeeId: string, delegation: string) {
  const who = `${committeeId}:${delegation.trim().toLowerCase()}`;
  return rateLimit(`sub-ip:${ip}`, 400, 10 * 60 * 1000) && rateLimit(`sub:${ip}:${who}`, 20, 10 * 60 * 1000);
}

/**
 * Insert with the next per-committee number. A per-committee advisory lock makes concurrent submissions
 * (a deadline rush) wait their turn instead of colliding on the same number.
 */
async function withNextNumber<T>(
  model: "resolution" | "amendment",
  committeeId: string,
  create: (tx: Prisma.TransactionClient, n: number) => Promise<T>,
): Promise<T> {
  return db.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${model}:${committeeId}`}))`;
      const agg =
        model === "resolution"
          ? await tx.resolution.aggregate({ where: { committeeId }, _max: { number: true } })
          : await tx.amendment.aggregate({ where: { committeeId }, _max: { number: true } });
      return create(tx, (agg._max.number ?? 0) + 1);
    },
    { maxWait: 15_000, timeout: 20_000 },
  );
}

const base = {
  committeeId: z.string().min(1, "Choose your committee."),
  delegationId: z.string().optional().default(""),
  delegationName: z.string().max(80, "Keep the delegation name under 80 characters.").optional().default(""),
};

const resolutionSchema = z.object({
  ...base,
  topic: z.string().trim().max(200).optional().default(""),
  coSubmitters: z.string().trim().max(600, "That list is too long.").optional().default(""),
  preambulatory: z.string().trim().min(1, "Add at least one preambulatory clause.").max(20000, "That is too long."),
  operative: z.string().trim().min(1, "Add at least one operative clause.").max(40000, "That is too long."),
});

/** Never let a database hiccup throw: the delegate keeps their form and gets a message instead of an error page. */
async function safely(fn: () => Promise<FormState<Submitted>>): Promise<FormState<Submitted>> {
  try {
    return await fn();
  } catch (e) {
    console.error("Submission failed", e);
    return { ok: false, error: "We couldn’t save that just now. Your text is still here, so please press submit again." };
  }
}

export async function submitResolution(prev: FormState<Submitted>, fd: FormData): Promise<FormState<Submitted>> {
  return safely(() => saveResolution(prev, fd));
}

export async function submitAmendment(prev: FormState<Submitted>, fd: FormData): Promise<FormState<Submitted>> {
  return safely(() => saveAmendment(prev, fd));
}

async function saveResolution(_prev: FormState<Submitted>, fd: FormData): Promise<FormState<Submitted>> {
  if (str(fd, "website")) return { ok: false, error: "Submission blocked." };
  const parsed = resolutionSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const v = parsed.data;
  if (!submissionAllowed(await clientIp(), v.committeeId, v.delegationId || v.delegationName)) {
    return { ok: false, error: "Too many submissions for this delegation. Please wait a few minutes." };
  }

  const committee = await db.committee.findUnique({ where: { id: v.committeeId } });
  if (!committee) return { ok: false, error: "That committee no longer exists.", fieldErrors: { committeeId: "Choose your committee." } };
  const delegation = await resolveDelegation(committee.id, v.delegationId, v.delegationName);
  if (!delegation) return { ok: false, error: "Please choose your delegation.", fieldErrors: { delegationId: "Choose your delegation from the list." } };
  if (splitClauses(v.preambulatory).length === 0 || splitClauses(v.operative).length === 0) {
    return { ok: false, error: "A resolution needs preambulatory and operative clauses." };
  }

  const code = trackingCode("R");
  const reso = await withNextNumber("resolution", committee.id, (tx, number) =>
    tx.resolution.create({
      data: {
        number,
        trackingCode: code,
        committeeId: committee.id,
        delegationId: delegation.id,
        topic: v.topic,
        coSubmitters: v.coSubmitters,
        preambulatory: v.preambulatory,
        operative: v.operative,
      },
    }),
  );
  return { ok: true, data: { code, reference: resolutionRef(committee.code, reso.number) } };
}

const amendmentSchema = z
  .object({
    ...base,
    resolutionId: z.string().optional().default(""),
    resolutionRef: z.string().trim().max(120).optional().default(""),
    clause: z.string().trim().min(1, "Say which clause you are amending.").max(120),
    action: z.enum(["ADD", "MODIFY", "STRIKE", "INSERT"], { error: "Choose substitute, insert, add or strike." }),
    text: z.string().trim().max(5000, "That is too long.").optional().default(""),
    insertAfter: z.string().trim().max(300, "That is too long.").optional().default(""),
    rationale: z.string().trim().max(2000, "That is too long.").optional().default(""),
  })
  .refine((v) => v.action === "STRIKE" || v.text.length > 0, {
    path: ["text"],
    message: "Write the exact wording to add, insert or substitute.",
  })
  .refine((v) => v.resolutionId || v.resolutionRef, {
    path: ["resolutionId"],
    message: "Say which resolution this amendment is for.",
  });

async function saveAmendment(_prev: FormState<Submitted>, fd: FormData): Promise<FormState<Submitted>> {
  if (str(fd, "website")) return { ok: false, error: "Submission blocked." };
  const parsed = amendmentSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const v = parsed.data;
  if (!submissionAllowed(await clientIp(), v.committeeId, v.delegationId || v.delegationName)) {
    return { ok: false, error: "Too many submissions for this delegation. Please wait a few minutes." };
  }

  const committee = await db.committee.findUnique({ where: { id: v.committeeId } });
  if (!committee) return { ok: false, error: "That committee no longer exists.", fieldErrors: { committeeId: "Choose your committee." } };
  const delegation = await resolveDelegation(committee.id, v.delegationId, v.delegationName);
  if (!delegation) return { ok: false, error: "Please choose your delegation.", fieldErrors: { delegationId: "Choose your delegation from the list." } };

  let resolutionId: string | null = null;
  if (v.resolutionId) {
    const r = await db.resolution.findFirst({ where: { id: v.resolutionId, committeeId: committee.id, status: "APPROVED" } });
    if (!r) return { ok: false, error: "That resolution is not available.", fieldErrors: { resolutionId: "Choose a resolution from the list." } };
    resolutionId = r.id;
  }

  const code = trackingCode("A");
  const am = await withNextNumber("amendment", committee.id, (tx, number) =>
    tx.amendment.create({
      data: {
        number,
        trackingCode: code,
        committeeId: committee.id,
        delegationId: delegation.id,
        resolutionId,
        resolutionRef: resolutionId ? "" : v.resolutionRef,
        clause: v.clause,
        action: v.action,
        text: v.action === "STRIKE" ? "" : v.text,
        insertAfter: v.action === "INSERT" ? v.insertAfter : "",
        rationale: v.rationale,
      },
    }),
  );
  return { ok: true, data: { code, reference: amendmentRef(committee.code, am.number) } };
}
