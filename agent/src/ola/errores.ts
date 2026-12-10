import type { Doc } from "./util.ts";

/**
 * Un lector no pudo interpretar la página de OLA. Sirve para distinguir
 * "OLA cambió su HTML" o "se venció la sesión" de "no hay resultados".
 */
export class ParseError extends Error {
  readonly lector: string;
  readonly causa: "estructura" | "sesion-vencida";
  constructor(lector: string, causa: "estructura" | "sesion-vencida", mensaje: string) {
    super(`[${lector}] ${mensaje}`);
    this.name = "ParseError";
    this.lector = lector;
    this.causa = causa;
  }
}

/** La página es el formulario de login (sesión vencida), no resultados. */
export function esPaginaDeLogin($: Doc): boolean {
  return $('input[name="login:user"]').length > 0 && $('input[name="login:pass"]').length > 0;
}

/**
 * Llamar cuando un lector no encontró ningún resultado: si la página es el
 * login, informa sesión vencida. Devuelve normalmente si simplemente no hay resultados.
 */
export function verificarPagina($: Doc, lector: string, marcadores: string[]): void {
  if (marcadores.some((m) => $(m).length > 0)) return;
  if (esPaginaDeLogin($)) throw new ParseError(lector, "sesion-vencida", "la página es el login de OLA: la sesión venció");
}

/** Falla con un mensaje claro cuando falta un dato obligatorio de un resultado. */
export function requerir<T>(lector: string, campo: string, valor: T | null | undefined, donde: string): T {
  if (valor === null || valor === undefined || valor === ("" as unknown as T)) {
    throw new ParseError(lector, "estructura", `falta "${campo}" en ${donde}: ¿OLA cambió su HTML?`);
  }
  return valor;
}

/** Ejecuta la validación Zod final y la convierte en un ParseError legible. */
export function validar<T>(lector: string, fn: () => T): T {
  try {
    return fn();
  } catch (err) {
    if (err instanceof ParseError) throw err;
    const msg = err instanceof Error ? err.message : String(err);
    throw new ParseError(lector, "estructura", `el resultado no cumple el esquema (¿OLA cambió su HTML?): ${msg.slice(0, 500)}`);
  }
}
