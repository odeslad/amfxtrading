-- Spec 107: the limits of the swing EMA gap, in pips; null = no limit.
ALTER TABLE "strategy_settings"
  ADD COLUMN "emaGapMin" DOUBLE PRECISION,
  ADD COLUMN "emaGapMax" DOUBLE PRECISION;
