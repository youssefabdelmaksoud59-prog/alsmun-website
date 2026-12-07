/**
 * Seeds the ALSMUN V committees. Safe to run more than once.
 *
 *   npm run db:seed              committees only
 *   npm run db:seed -- --demo    also adds demo delegations, a schedule and demo access codes
 *   npm run db:seed -- --if-empty  only when there are no committees yet (used on every deploy,
 *                                  so committees the secretariat deletes don't come back)
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

type SeedCommittee = { code: string; name: string; description: string; topics: string[] };

/** Kept in step with prisma/migrations/20261206230000_committee_descriptions, which updates the live site. */
const COMMITTEES: SeedCommittee[] = [
  {
    code: "GA",
    name: "General Assembly",
    description:
      "The central deliberative organ of the UN. GA delegates master coalition-building, bloc strategy, and achieving majority consensus on the world's most pressing issues.",
    topics: ["Addressing Hidden Forms of Human Trafficking and Strengthening Protection for Vulnerable Populations", "Protecting Children's Rights to Freedom of Expression and Participation in the Digital Environment"],
  },
  {
    code: "SC",
    name: "Security Council",
    description:
      "Primary responsibility for international peace and security. Fifteen seats, five permanent members with veto power. Delegates navigate the highest-stakes negotiations and respond to armed conflict.",
    topics: ["The Yemen Conflict and the Threat to Regional and International Security"],
  },
  {
    code: "HRC",
    name: "Human Rights Council",
    description:
      "The UN's principal body for human rights. Delegates examine violations, develop accountability frameworks, and craft resolutions upholding the dignity of all people.",
    topics: ["Addressing the Human Rights Consequences of Internet Shutdowns and Restrictions on Communication During Armed Conflicts", "Investigating the Protection of Indigenous Territorial Rights and Environment Amid Illegal Mining Disputes, Environmental Degradation and Violence in Colombia"],
  },
  {
    code: "ICJ",
    name: "International Court of Justice",
    description:
      "The UN's principal judicial organ. Runs through legal argumentation, written memorials, and oral pleadings. Delegates act as judges, applicants, and respondents with full courtroom formality.",
    topics: ["Venezuela vs. USA — Trump's Extradition of Nicolás Maduro", "Russia vs. UK — Alexander Litvinenko's Assassination"],
  },
  {
    code: "UNODC",
    name: "UN Office on Drugs and Crime",
    description:
      "UNODC tackles transnational organised crime, drug trafficking, corruption, and terrorism financing. Delegates strengthen international legal frameworks and cooperative enforcement mechanisms.",
    topics: ["Combatting the Prosecution of Victims of Human Trafficking for Crimes Committed Under Coercion", "Addressing the Economic Dependence of Developing Countries on Organized Criminal Activity and Illicit Economies"],
  },
  {
    code: "SPECPOL",
    name: "Special Political and Decolonization Committee",
    description:
      "Addresses politically sensitive matters and the legacy of decolonisation — self-determination, peacekeeping mandates, the status of non-self-governing territories, and sovereignty in modern geopolitics.",
    topics: ["The Regulation of Foreign Military Basing Agreements and the Preservation of Host-State Sovereignty in Contested and Strategic Regions", "The Governance of Natural Resource Exploitation in Outer Space and the Question of Equitable Access"],
  },
  {
    code: "ECOSOC",
    name: "Economic & Social Council",
    description:
      "The UN's central forum for economic, social, and environmental policy. Delegates design sustainable development frameworks and tackle systemic inequalities perpetuating global poverty.",
    topics: ["Evaluating the Role of Private Wealth in Shaping International Development Priorities", "The Question of Whether Developed Countries Should Bear Greater Responsibility for Enforcing Global Fossil Fuel Restrictions"],
  },
  {
    code: "HSC",
    name: "Historical Security Council",
    description:
      "Delegates inhabit historical country positions during a defining geopolitical moment, responding to crises with no foreknowledge of outcomes — one of ALSMUN V's most unique experiences.",
    topics: ["Addressing the Situation in Central Europe Regarding Foreign Military Intervention in the Hungarian People's Republic (1956)"],
  },
  {
    code: "SCMA",
    name: "Special Committee on Mysterious Affairs",
    description:
      "SCMA is ALSMUN V's most enigmatic committee. Its mandate, agenda, and proceedings are classified until the conference opens. Adaptability and creative diplomacy are essential.",
    topics: ["▸ To be revealed at the conference", "▸ Classified until opening day"],
  },
  {
    code: "JC A",
    name: "Junior Committee A",
    description:
      "JC-A offers middle school delegates their first taste of parliamentary diplomacy. Simplified rules help first-timers build confident argumentation and consensus-building skills.",
    topics: ["Addressing the Impact of Artificial Intelligence on Job Opportunities and Its Potential to Increase Unemployment Rates", "Evaluating the Dangers and Risks of Plastic Pollution in Oceans and Strategies to Reduce Its Impact on Marine Ecosystems"],
  },
  {
    code: "JC B",
    name: "Junior Committee B",
    description:
      "A parallel middle school track running concurrently with JC-A. A dedicated chair team creates a nurturing yet intellectually stimulating environment for emerging diplomats.",
    topics: ["The Question of Protecting Humanitarian Aid from Political Manipulation", "Addressing the Restrictions of Religious Clothing in Public Spaces"],
  },
];

const DEMO_DELEGATIONS = [
  "Brazil", "China", "Egypt", "France", "Germany", "India", "Japan", "Kenya", "Mexico",
  "Russian Federation", "Saudi Arabia", "South Africa", "United Kingdom", "United States of America",
];

async function main() {
  const demo = process.argv.includes("--demo");
  if (process.argv.includes("--if-empty") && (await db.committee.count()) > 0) {
    console.log("Committees already exist; leaving them as they are.");
    return;
  }
  for (const [i, c] of COMMITTEES.entries()) {
    const data = { code: c.code, name: c.name, description: c.description, topics: c.topics.join("\n"), sortOrder: i * 10 };
    await db.committee.upsert({ where: { code: c.code }, create: data, update: {} });
  }
  console.log(`Committees ready: ${COMMITTEES.map((c) => c.code).join(", ")}`);

  if (!demo) return;

  const committees = await db.committee.findMany();
  for (const c of committees) {
    await db.delegation.createMany({ data: DEMO_DELEGATIONS.map((name) => ({ committeeId: c.id, name })), skipDuplicates: true });
  }
  const ga = committees.find((c) => c.code === "GA")!;

  if ((await db.scheduleItem.count()) === 0) {
    const day = new Date();
    day.setUTCHours(0, 0, 0, 0);
    const at = (h: number, m = 0) => new Date(day.getTime() + ((h - 2) * 60 + m) * 60 * 1000); // Cairo is UTC+2
    await db.scheduleItem.createMany({
      data: [
        { title: "Registration and badges", startsAt: at(8), endsAt: at(9), location: "Main entrance" },
        { title: "Opening ceremony", startsAt: at(9), endsAt: at(10), location: "Main hall" },
        { title: "Committee session 1", startsAt: at(10, 15), endsAt: at(12, 30) },
        { title: "Lunch", startsAt: at(12, 30), endsAt: at(13, 30), location: "Cafeteria" },
        { title: "Committee session 2", startsAt: at(13, 30), endsAt: at(16) },
        { title: "GA lobbying", startsAt: at(16), endsAt: at(16, 45), committeeId: ga.id, location: "Room 101" },
      ],
    });
  }

  // Demo access codes. Never run --demo against the live database.
  await db.committee.update({ where: { id: ga.id }, data: { chairCode: "ga-demo-code" } });
  const sc = committees.find((c) => c.code === "SC")!;
  await db.committee.update({ where: { id: sc.id }, data: { chairCode: "sc-demo-code" } });
  await db.appSetting.upsert({
    where: { key: "secretariatCodeHash" },
    create: { key: "secretariatCodeHash", value: await bcrypt.hash("sec-demo-code", 11) },
    update: {},
  });
  await db.appSetting.upsert({
    where: { key: "ownerCodeHash" },
    create: { key: "ownerCodeHash", value: await bcrypt.hash("owner-demo-code", 11) },
    update: {},
  });
  console.log("Demo codes: GA chair ga-demo-code, SC chair sc-demo-code, secretariat sec-demo-code, owner owner-demo-code");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
