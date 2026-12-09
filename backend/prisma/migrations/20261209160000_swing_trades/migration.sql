-- Spec 099: the swing backtest, one row per trade.
CREATE TABLE "swing_trades" (
    "id" SERIAL NOT NULL,
    "broker" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "d1Case" TEXT NOT NULL,
    "entryAt" TIMESTAMP(3) NOT NULL,
    "entryPrice" DOUBLE PRECISION NOT NULL,
    "stop" DOUBLE PRECISION NOT NULL,
    "tp" DOUBLE PRECISION NOT NULL,
    "exitAt" TIMESTAMP(3),
    "exitPrice" DOUBLE PRECISION,
    "exitReason" TEXT,
    "r" DOUBLE PRECISION,
    "mfeR" DOUBLE PRECISION NOT NULL,
    "periods" TEXT NOT NULL,

    CONSTRAINT "swing_trades_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "swing_trades_broker_symbol_idx" ON "swing_trades"("broker", "symbol");

CREATE INDEX "swing_trades_exitAt_idx" ON "swing_trades"("exitAt");
