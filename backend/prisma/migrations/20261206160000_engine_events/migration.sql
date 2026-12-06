-- Spec 079: what the engine did and why, kept 30 days.
-- CreateTable
CREATE TABLE "engine_events" (
    "id" SERIAL NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "broker" TEXT,
    "symbol" TEXT,
    "crossAt" TIMESTAMP(3),
    "direction" TEXT,
    "action" TEXT NOT NULL,
    "detail" TEXT NOT NULL,

    CONSTRAINT "engine_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "engine_events_at_idx" ON "engine_events"("at" DESC);

-- CreateIndex
CREATE INDEX "engine_events_broker_at_idx" ON "engine_events"("broker", "at" DESC);

