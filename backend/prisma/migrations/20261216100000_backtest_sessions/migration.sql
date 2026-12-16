-- Spec 110: saved backtest sessions per user (the session as JSON plus the columns of the list).
-- CreateTable
CREATE TABLE "backtest_sessions" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "broker" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "instant" INTEGER NOT NULL,
    "closedCount" INTEGER NOT NULL DEFAULT 0,
    "totalR" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "backtest_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "backtest_sessions_userId_idx" ON "backtest_sessions"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "backtest_sessions_userId_name_key" ON "backtest_sessions"("userId", "name");

-- AddForeignKey
ALTER TABLE "backtest_sessions" ADD CONSTRAINT "backtest_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

