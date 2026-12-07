-- CreateEnum
CREATE TYPE "VoteOutcome" AS ENUM ('PASSED', 'FAILED');

-- AlterTable
ALTER TABLE "Resolution" ADD COLUMN "outcome" "VoteOutcome",
ADD COLUMN "outcomeAt" TIMESTAMP(3);
