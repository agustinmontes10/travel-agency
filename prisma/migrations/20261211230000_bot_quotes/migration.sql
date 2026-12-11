-- Tarea 2.1: esquema del bot de cotizaciones.
-- La tabla "Quote" del cotizador manual pasa a llamarse "ManualQuote" (se conservan
-- sus datos hasta las tareas 2.2 y 9.4) y se crea una "Quote" nueva para el bot.

-- RenameTable
ALTER TABLE "Quote" RENAME TO "ManualQuote";
ALTER TABLE "ManualQuote" RENAME CONSTRAINT "Quote_pkey" TO "ManualQuote_pkey";

-- CreateEnum
CREATE TYPE "QuoteStatus" AS ENUM ('ABIERTA', 'CERRADA', 'ARCHIVADA');

-- CreateEnum
CREATE TYPE "QuoteMessageRole" AS ENUM ('AGENTE', 'BOT', 'SISTEMA');

-- CreateEnum
CREATE TYPE "QuoteItemType" AS ENUM ('VUELO', 'HOTEL', 'TRASLADO');

-- CreateEnum
CREATE TYPE "QuoteItemStatus" AS ENUM ('OPCION', 'APROBADO', 'DESCARTADO');

-- CreateEnum
CREATE TYPE "JobType" AS ENUM ('RESPONDER', 'REVERIFICAR', 'LOGIN_OLA');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('PENDIENTE', 'EN_CURSO', 'REQUIERE_INTERVENCION', 'COMPLETADO', 'FALLIDO', 'CANCELADO');

-- CreateTable
CREATE TABLE "Quote" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "passengerName" TEXT NOT NULL DEFAULT '',
    "origin" TEXT NOT NULL DEFAULT '',
    "destination" TEXT NOT NULL DEFAULT '',
    "departureDate" DATE,
    "returnDate" DATE,
    "adults" INTEGER NOT NULL DEFAULT 0,
    "children" INTEGER NOT NULL DEFAULT 0,
    "childrenAges" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "infants" INTEGER NOT NULL DEFAULT 0,
    "status" "QuoteStatus" NOT NULL DEFAULT 'ABIERTA',
    "commissionPct" DOUBLE PRECISION,
    "commissionAmount" DOUBLE PRECISION,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Quote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuoteMessage" (
    "id" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "role" "QuoteMessageRole" NOT NULL,
    "content" TEXT NOT NULL,
    "data" JSONB,
    "jobId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuoteMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuoteItem" (
    "id" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "type" "QuoteItemType" NOT NULL,
    "status" "QuoteItemStatus" NOT NULL DEFAULT 'OPCION',
    "position" INTEGER NOT NULL DEFAULT 0,
    "summary" TEXT NOT NULL,
    "netTotal" DOUBLE PRECISION NOT NULL,
    "netPerPerson" DOUBLE PRECISION,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "netVerified" BOOLEAN NOT NULL DEFAULT true,
    "consultedAt" TIMESTAMP(3) NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "previousNetTotal" DOUBLE PRECISION,
    "available" BOOLEAN NOT NULL DEFAULT true,
    "olaUrl" TEXT,
    "olaRef" TEXT,
    "data" JSONB NOT NULL,
    "messageId" TEXT,
    "jobId" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuoteItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Job" (
    "id" TEXT NOT NULL,
    "quoteId" TEXT,
    "type" "JobType" NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'PENDIENTE',
    "input" JSONB,
    "progress" TEXT NOT NULL DEFAULT '',
    "progressPct" INTEGER,
    "intervention" JSONB,
    "interventionReply" TEXT,
    "error" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lockedBy" TEXT,
    "lockedAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Job_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "QuoteMessage_quoteId_createdAt_idx" ON "QuoteMessage"("quoteId", "createdAt");

-- CreateIndex
CREATE INDEX "QuoteItem_quoteId_type_status_idx" ON "QuoteItem"("quoteId", "type", "status");

-- CreateIndex
CREATE INDEX "Job_status_createdAt_idx" ON "Job"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Job_quoteId_idx" ON "Job"("quoteId");

-- CreateIndex
CREATE INDEX "Quote_updatedAt_idx" ON "Quote"("updatedAt");

-- CreateIndex
CREATE INDEX "Quote_destination_idx" ON "Quote"("destination");

-- CreateIndex
CREATE INDEX "Quote_departureDate_idx" ON "Quote"("departureDate");

-- AddForeignKey
ALTER TABLE "QuoteMessage" ADD CONSTRAINT "QuoteMessage_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuoteMessage" ADD CONSTRAINT "QuoteMessage_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuoteItem" ADD CONSTRAINT "QuoteItem_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuoteItem" ADD CONSTRAINT "QuoteItem_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "QuoteMessage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuoteItem" ADD CONSTRAINT "QuoteItem_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

