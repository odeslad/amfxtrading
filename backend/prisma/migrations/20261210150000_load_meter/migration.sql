-- Spec 101: measure the news freeze.
ALTER TABLE "server_samples"
  ADD COLUMN "backendCpu" REAL,
  ADD COLUMN "loopMeanMs" REAL,
  ADD COLUMN "loopMaxMs" REAL,
  ADD COLUMN "wsSkipped" INTEGER,
  ADD COLUMN "wsCut" SMALLINT;

CREATE TABLE "pipe_samples" (
    "time" TIMESTAMP(3) NOT NULL,
    "broker" TEXT NOT NULL,
    "ticks" INTEGER NOT NULL,
    "positions" INTEGER NOT NULL,
    "account" INTEGER NOT NULL,
    "maxGapS" REAL NOT NULL,

    CONSTRAINT "pipe_samples_pkey" PRIMARY KEY ("time","broker")
);
