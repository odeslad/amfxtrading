-- Spec 068: equity of each account at the start of its trading day (23:00 Europe/Madrid).
-- CreateTable
CREATE TABLE "account_day_starts" (
    "id" SERIAL NOT NULL,
    "broker" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "equity" DOUBLE PRECISION NOT NULL,
    "takenAt" TIMESTAMP(3) NOT NULL,
    "operations" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "account_day_starts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "account_day_starts_broker_day_key" ON "account_day_starts"("broker", "day");
