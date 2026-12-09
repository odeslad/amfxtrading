-- Spec 095: four TPs by the signal's case against the D1 trend; signals carry their direction and D1 state.
ALTER TABLE "strategy_settings"
    ADD COLUMN "tpWithStrong" DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN "tpWithNormal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN "tpCounterNormal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN "tpCounterStrong" DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE "watchlist_day_signals"
    ADD COLUMN "direction" TEXT,
    ADD COLUMN "d1State" TEXT;

ALTER TABLE "engine_entries" ADD COLUMN "tpCase" TEXT;
