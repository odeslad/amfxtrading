-- Spec 077: the watchlist engine's settings and the entries it placed.
-- CreateTable
CREATE TABLE "engine_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "on" BOOLEAN NOT NULL DEFAULT false,
    "brokers" TEXT[] DEFAULT ARRAY['demo']::TEXT[],
    "fromHour" INTEGER NOT NULL DEFAULT 23,
    "target" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "spreadSaving" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "engine_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "engine_entries" (
    "id" SERIAL NOT NULL,
    "broker" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "crossAt" TIMESTAMP(3) NOT NULL,
    "direction" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "stop" DOUBLE PRECISION NOT NULL,
    "ticket" INTEGER,
    "kind" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "engine_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "engine_entries_state_idx" ON "engine_entries"("state");

-- CreateIndex
CREATE UNIQUE INDEX "engine_entries_broker_symbol_crossAt_key" ON "engine_entries"("broker", "symbol", "crossAt");

