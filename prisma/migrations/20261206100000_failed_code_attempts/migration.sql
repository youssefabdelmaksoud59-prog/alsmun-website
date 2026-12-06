-- Wrong access codes, shared across server instances so the limit actually holds on Vercel.
CREATE TABLE "FailedCodeAttempt" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FailedCodeAttempt_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "FailedCodeAttempt_key_createdAt_idx" ON "FailedCodeAttempt"("key", "createdAt");
