/**
 * Load-test data, for a throwaway test database only (never the live one).
 * Runs the demo seed first, then gives every committee a chair code "lt-<code>" and
 * a few resolutions and amendments that chairs have approved, so delegates have something to read.
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const PRE = "Recognising the importance of the issue,\n\nNoting with concern the lack of progress so far,";
const OPS = "1. Calls upon all member states to act;\n\n2. Encourages regional cooperation;\n\n3. Requests a report on progress;";

async function main() {
  if (!process.env.LOADTEST_SEED) throw new Error("Set LOADTEST_SEED=1 to confirm this is a test database.");
  const committees = await db.committee.findMany({ include: { delegations: true } });
  for (const c of committees) {
    await db.committee.update({ where: { id: c.id }, data: { chairCode: `lt-${c.code.toLowerCase().replace(/\s+/g, "")}` } });
    if ((await db.resolution.count({ where: { committeeId: c.id } })) > 0) continue;
    for (let i = 0; i < 4; i++) {
      const d = c.delegations[i % c.delegations.length];
      const r = await db.resolution.create({
        data: {
          number: i + 1, trackingCode: `R-LT${c.code.replace(/\s+/g, "")}${i}`, committeeId: c.id, delegationId: d.id,
          topic: "Seeded topic", preambulatory: PRE, operative: OPS, status: i < 3 ? "APPROVED" : "PENDING", reviewedAt: new Date(),
        },
      });
      for (let j = 0; j < 3; j++) {
        await db.amendment.create({
          data: {
            number: i * 3 + j + 1, trackingCode: `A-LT${c.code.replace(/\s+/g, "")}${i}${j}`, committeeId: c.id,
            delegationId: c.delegations[(i + j + 1) % c.delegations.length].id, resolutionId: r.id,
            clause: `Operative clause ${j + 1}`, action: "MODIFY", text: "Replace with stronger wording", status: "APPROVED", reviewedAt: new Date(),
          },
        });
      }
    }
  }
  console.log(`Load-test data ready for ${committees.length} committees.`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
