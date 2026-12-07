-- Spec 086: the pairs each engine account skips; empty = every pair on.
ALTER TABLE "engine_account_settings" ADD COLUMN "pairsOff" TEXT[] DEFAULT ARRAY[]::TEXT[];
