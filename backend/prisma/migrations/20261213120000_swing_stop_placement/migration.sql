-- Spec 106: the swing stop placement, and each swing trade's MAE.
ALTER TABLE "strategy_settings" ADD COLUMN "stopPlacement" TEXT NOT NULL DEFAULT 'candle';

ALTER TABLE "swing_trades" ADD COLUMN "maeR" DOUBLE PRECISION NOT NULL DEFAULT 0;
