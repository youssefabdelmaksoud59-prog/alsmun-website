-- CreateEnum
CREATE TYPE "VoteOutcome" AS ENUM ('PASSED', 'FAILED');

-- AlterEnum
ALTER TYPE "AmendmentAction" ADD VALUE 'INSERT';

-- AlterTable
ALTER TABLE "Resolution" ADD COLUMN "outcome" "VoteOutcome",
ADD COLUMN "outcomeAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Amendment" ADD COLUMN "insertAfter" TEXT NOT NULL DEFAULT '',
ADD COLUMN "outcome" "VoteOutcome",
ADD COLUMN "outcomeAt" TIMESTAMP(3);
