-- Committee descriptions, plus the official ALSMUN V names, descriptions and topics (Khaled, 2026-12-06).
ALTER TABLE "Committee" ADD COLUMN "description" TEXT NOT NULL DEFAULT '';

-- Junior Assembly A/B became Junior Committee A/B. Old /delegate/JA%20A links redirect in middleware.
UPDATE "Committee" SET "code" = 'JC A' WHERE "code" = 'JA A' AND NOT EXISTS (SELECT 1 FROM "Committee" WHERE "code" = 'JC A');
UPDATE "Committee" SET "code" = 'JC B' WHERE "code" = 'JA B' AND NOT EXISTS (SELECT 1 FROM "Committee" WHERE "code" = 'JC B');

UPDATE "Committee" SET "name" = $$Junior Committee A$$, "topics" = $$Addressing the Impact of Artificial Intelligence on Job Opportunities and Its Potential to Increase Unemployment Rates
Evaluating the Dangers and Risks of Plastic Pollution in Oceans and Strategies to Reduce Its Impact on Marine Ecosystems$$,
  "description" = $$JC-A offers middle school delegates their first taste of parliamentary diplomacy. Simplified rules help first-timers build confident argumentation and consensus-building skills.$$
WHERE "code" = 'JC A';

UPDATE "Committee" SET "name" = $$Junior Committee B$$, "topics" = $$The Question of Protecting Humanitarian Aid from Political Manipulation
Addressing the Restrictions of Religious Clothing in Public Spaces$$,
  "description" = $$A parallel middle school track running concurrently with JC-A. A dedicated chair team creates a nurturing yet intellectually stimulating environment for emerging diplomats.$$
WHERE "code" = 'JC B';

UPDATE "Committee" SET "name" = $$Human Rights Council$$, "topics" = $$Addressing the Human Rights Consequences of Internet Shutdowns and Restrictions on Communication During Armed Conflicts
Investigating the Protection of Indigenous Territorial Rights and Environment Amid Illegal Mining Disputes, Environmental Degradation and Violence in Colombia$$,
  "description" = $$The UN's principal body for human rights. Delegates examine violations, develop accountability frameworks, and craft resolutions upholding the dignity of all people.$$
WHERE "code" = 'HRC';

UPDATE "Committee" SET "name" = $$General Assembly$$, "topics" = $$Addressing Hidden Forms of Human Trafficking and Strengthening Protection for Vulnerable Populations
Protecting Children's Rights to Freedom of Expression and Participation in the Digital Environment$$,
  "description" = $$The central deliberative organ of the UN. GA delegates master coalition-building, bloc strategy, and achieving majority consensus on the world's most pressing issues.$$
WHERE "code" = 'GA';

UPDATE "Committee" SET "name" = $$Special Political and Decolonization Committee$$, "topics" = $$The Regulation of Foreign Military Basing Agreements and the Preservation of Host-State Sovereignty in Contested and Strategic Regions
The Governance of Natural Resource Exploitation in Outer Space and the Question of Equitable Access$$,
  "description" = $$Addresses politically sensitive matters and the legacy of decolonisation — self-determination, peacekeeping mandates, the status of non-self-governing territories, and sovereignty in modern geopolitics.$$
WHERE "code" = 'SPECPOL';

UPDATE "Committee" SET "name" = $$Economic & Social Council$$, "topics" = $$Evaluating the Role of Private Wealth in Shaping International Development Priorities
The Question of Whether Developed Countries Should Bear Greater Responsibility for Enforcing Global Fossil Fuel Restrictions$$,
  "description" = $$The UN's central forum for economic, social, and environmental policy. Delegates design sustainable development frameworks and tackle systemic inequalities perpetuating global poverty.$$
WHERE "code" = 'ECOSOC';

UPDATE "Committee" SET "name" = $$UN Office on Drugs and Crime$$, "topics" = $$Combatting the Prosecution of Victims of Human Trafficking for Crimes Committed Under Coercion
Addressing the Economic Dependence of Developing Countries on Organized Criminal Activity and Illicit Economies$$,
  "description" = $$UNODC tackles transnational organised crime, drug trafficking, corruption, and terrorism financing. Delegates strengthen international legal frameworks and cooperative enforcement mechanisms.$$
WHERE "code" = 'UNODC';

UPDATE "Committee" SET "name" = $$International Court of Justice$$, "topics" = $$Venezuela vs. USA — Trump's Extradition of Nicolás Maduro
Russia vs. UK — Alexander Litvinenko's Assassination$$,
  "description" = $$The UN's principal judicial organ. Runs through legal argumentation, written memorials, and oral pleadings. Delegates act as judges, applicants, and respondents with full courtroom formality.$$
WHERE "code" = 'ICJ';

UPDATE "Committee" SET "name" = $$Security Council$$, "topics" = $$The Yemen Conflict and the Threat to Regional and International Security$$,
  "description" = $$Primary responsibility for international peace and security. Fifteen seats, five permanent members with veto power. Delegates navigate the highest-stakes negotiations and respond to armed conflict.$$
WHERE "code" = 'SC';

UPDATE "Committee" SET "name" = $$Historical Security Council$$, "topics" = $$Addressing the Situation in Central Europe Regarding Foreign Military Intervention in the Hungarian People's Republic (1956)$$,
  "description" = $$Delegates inhabit historical country positions during a defining geopolitical moment, responding to crises with no foreknowledge of outcomes — one of ALSMUN V's most unique experiences.$$
WHERE "code" = 'HSC';

UPDATE "Committee" SET "name" = $$Special Committee on Mysterious Affairs$$, "topics" = $$▸ To be revealed at the conference
▸ Classified until opening day$$,
  "description" = $$SCMA is ALSMUN V's most enigmatic committee. Its mandate, agenda, and proceedings are classified until the conference opens. Adaptability and creative diplomacy are essential.$$
WHERE "code" = 'SCMA';
