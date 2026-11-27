-- Spec 065: daily notebook (one note per user and day, linked closed trades, screenshot files).
-- CreateTable
CREATE TABLE "notebook_notes" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "day" DATE NOT NULL,
    "text" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notebook_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notebook_note_trades" (
    "noteId" INTEGER NOT NULL,
    "ticket" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notebook_note_trades_pkey" PRIMARY KEY ("noteId","ticket")
);

-- CreateTable
CREATE TABLE "notebook_screenshots" (
    "id" SERIAL NOT NULL,
    "noteId" INTEGER NOT NULL,
    "fileName" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notebook_screenshots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "notebook_notes_userId_day_key" ON "notebook_notes"("userId", "day");

-- CreateIndex
CREATE INDEX "notebook_note_trades_ticket_idx" ON "notebook_note_trades"("ticket");

-- CreateIndex
CREATE UNIQUE INDEX "notebook_screenshots_fileName_key" ON "notebook_screenshots"("fileName");

-- CreateIndex
CREATE INDEX "notebook_screenshots_noteId_idx" ON "notebook_screenshots"("noteId");

-- AddForeignKey
ALTER TABLE "notebook_notes" ADD CONSTRAINT "notebook_notes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notebook_note_trades" ADD CONSTRAINT "notebook_note_trades_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "notebook_notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notebook_note_trades" ADD CONSTRAINT "notebook_note_trades_ticket_fkey" FOREIGN KEY ("ticket") REFERENCES "trades"("ticket") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notebook_screenshots" ADD CONSTRAINT "notebook_screenshots_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "notebook_notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

