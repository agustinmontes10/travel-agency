import * as cheerio from "cheerio";
import type { CheerioAPI } from "cheerio";

export type Doc = CheerioAPI;
// Evitamos importar tipos internos de cheerio: un "nodo" es lo que devuelve $(...)
export type Sel = ReturnType<CheerioAPI>;

export function load(html: string): Doc {
  return cheerio.load(html);
}

export function clean(s: string | undefined | null): string {
  return (s ?? "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Número tal cual aparece en OLA. Acepta formato es-AR ("1.234,56", "92") y
 * decimal con punto ("101.79", usado en tarifas por noche y cancelaciones).
 * Devuelve null si no hay ningún número.
 */
export function parseNumero(raw: string | undefined | null): number | null {
  const m = clean(raw).match(/-?\d[\d.,]*/);
  if (!m) return null;
  const t = m[0];
  if (t.includes(",")) return Number(t.replace(/\./g, "").replace(",", "."));
  // sin coma: "1.234.567" es miles; "101.79" es decimal
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ""));
  return Number(t);
}

/** "USD 1.234,56" -> { moneda: "USD", monto: 1234.56 } */
export function parseDinero(raw: string | undefined | null): { moneda: string | null; monto: number | null } {
  const t = clean(raw);
  const mon = t.match(/\b([A-Z]{3})\b/);
  return { moneda: mon ? mon[1] : null, monto: parseNumero(t) };
}

export function redondear2(n: number): number {
  return Math.round(n * 100) / 100;
}

const MESES: Record<string, number> = {
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7,
  agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
};
const MESES_ABREV: Record<string, number> = {
  ENE: 1, FEB: 2, MAR: 3, ABR: 4, MAY: 5, JUN: 6, JUL: 7, AGO: 8, SEP: 9, SET: 9, OCT: 10, NOV: 11, DIC: 12,
};

export function iso(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** "Lunes 08 de Marzo 2027" -> "2027-03-08" */
export function parseFechaLarga(raw: string): string | null {
  const m = clean(raw).match(/(\d{1,2}) de ([A-Za-zÁÉÍÓÚáéíóú]+) (\d{4})/);
  if (!m) return null;
  const mes = MESES[m[2].toLowerCase()];
  return mes ? iso(Number(m[3]), mes, Number(m[1])) : null;
}

/** "LUN 08, MAR" (sin año) -> { dia, mes } */
export function parseDiaMesAbrev(raw: string): { dia: number; mes: number } | null {
  const m = clean(raw).match(/(\d{1,2}),?\s+([A-Za-z]{3})/);
  if (!m) return null;
  const mes = MESES_ABREV[m[2].toUpperCase()];
  return mes ? { dia: Number(m[1]), mes } : null;
}

/** "08:25 hs" -> 505 (minutos) */
export function parseDuracionMin(raw: string): number | null {
  const m = clean(raw).match(/(\d{1,3}):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}
