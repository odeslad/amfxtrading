-- Spec 076: stored signal outcomes of each closed watchlist day, and saved stats configs per user.
-- CreateTable
CREATE TABLE "watchlist_days" (
    "day" TIMESTAMP(3) NOT NULL,
    "storedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "watchlist_days_pkey" PRIMARY KEY ("day")
);

-- CreateTable
CREATE TABLE "watchlist_day_signals" (
    "id" SERIAL NOT NULL,
    "day" TIMESTAMP(3) NOT NULL,
    "broker" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "crossAt" TIMESTAMP(3) NOT NULL,
    "r" DOUBLE PRECISION NOT NULL,
    "mfeR" DOUBLE PRECISION,
    "riskPips" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "watchlist_day_signals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "watchlist_stats_configs" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "broker" TEXT,
    "fromHour" INTEGER NOT NULL DEFAULT 23,
    "target" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "rangeDays" INTEGER NOT NULL DEFAULT 30,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "watchlist_stats_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "watchlist_day_signals_day_broker_idx" ON "watchlist_day_signals"("day", "broker");

-- CreateIndex
CREATE INDEX "watchlist_stats_configs_userId_idx" ON "watchlist_stats_configs"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "watchlist_stats_configs_userId_name_key" ON "watchlist_stats_configs"("userId", "name");

-- AddForeignKey
ALTER TABLE "watchlist_day_signals" ADD CONSTRAINT "watchlist_day_signals_day_fkey" FOREIGN KEY ("day") REFERENCES "watchlist_days"("day") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watchlist_stats_configs" ADD CONSTRAINT "watchlist_stats_configs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

