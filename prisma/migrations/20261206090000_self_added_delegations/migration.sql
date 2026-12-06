-- Delegations that delegates typed themselves (before the chairs added a roster).
-- They don't count as the committee's roster, so they never lock other delegates out.
ALTER TABLE "Delegation" ADD COLUMN "selfAdded" BOOLEAN NOT NULL DEFAULT false;
