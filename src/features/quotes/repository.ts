// Cotizador manual: usa la tabla ManualQuote (ex "Quote") hasta que el bot lo reemplace (tarea 9.4).
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

export type QuoteWriteData = Omit<Prisma.ManualQuoteUncheckedCreateInput, "id" | "createdAt" | "updatedAt">;

export async function create(data: QuoteWriteData) {
  return db.manualQuote.create({ data });
}

export async function update(id: string, data: QuoteWriteData) {
  return db.manualQuote.update({ where: { id }, data });
}

export async function findById(id: string) {
  return db.manualQuote.findUnique({ where: { id } });
}

export async function findAll() {
  return db.manualQuote.findMany({ orderBy: { createdAt: "desc" } });
}

export async function remove(id: string) {
  return db.manualQuote.delete({ where: { id } });
}
