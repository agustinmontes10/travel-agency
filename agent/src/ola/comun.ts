import { clean, parseDinero, parseNumero, type Doc, type Sel } from "./util.ts";
import type { Cancelacion, DetalleTarifa } from "./schemas.ts";

/** Lee una tabla "NETO AGENCIA | IVA | GASTO | TOTAL" (izquierda) o "VENTA AGENCIA | …" (derecha). */
function leerTabla($: Doc, tabla: Sel) {
  if (!tabla.length) return null;
  const filas = tabla.find("tr").toArray();
  const celdas = filas.length > 1 ? $(filas[1]).find("td").toArray() : [];
  const valores = celdas.map((c) => parseDinero($(c).text()));
  const total = parseDinero($(filas[filas.length - 1]).find("td").last().text());
  return {
    moneda: total.moneda ?? valores[0]?.moneda ?? null,
    base: valores[0]?.monto ?? null,
    iva: valores[1]?.monto ?? null,
    gestion: valores[2]?.monto ?? null,
    total: total.monto,
  };
}

/**
 * Detalle de una tarifa de hotel/traslado a partir de su `.tarifa-card`
 * (o cualquier contenedor que la incluya). Devuelve null si OLA no embebió
 * el desglose.
 */
export function leerDetalleTarifa($: Doc, contenedor: Sel): DetalleTarifa | null {
  const izq = leerTabla($, contenedor.find("table.tarifa-tabla-izq").first());
  const der = leerTabla($, contenedor.find("table.tarifa-tabla-der").first());
  const comision = parseNumero(contenedor.find(".tarifa-comision").first().text());
  const rgTxt = contenedor.find(".tarifa-rg").first().text();
  const rg = /\d/.test(rgTxt) ? parseNumero(rgTxt.replace(/RG\s*\d+/i, "")) : null;
  if (!izq && !der && comision === null) return null;
  return {
    moneda: izq?.moneda ?? der?.moneda ?? null,
    netoAgencia: izq?.base ?? null,
    ivaAPagar: izq?.iva ?? null,
    gastoGestion: izq?.gestion ?? null,
    totalAPagarAOla: izq?.total ?? null,
    ventaAgencia: der?.base ?? null,
    ivaACobrar: der?.iva ?? null,
    totalACobrarAPasajero: der?.total ?? null,
    comision,
    rg5617: rg,
  };
}

/** Precio mostrado en el listado (`.precio-actual`): es VENTA AGENCIA. */
export function leerPrecioListado(contenedor: Sel): number | null {
  return parseNumero(contenedor.find(".precio-actual").first().text());
}

/** Políticas de cancelación de un hotel/traslado. */
export function leerCancelacion($: Doc, contenedor: Sel): Cancelacion {
  const pol = contenedor.find(".politicas-cancelacion").first();
  const noReembolsable = contenedor.find(".no-reembolsable").length > 0;
  const aPartirDel = clean(pol.find(".a-partir").first().text()).replace(/^Gastos de cancelación a partir del\s*/i, "") || null;
  const url = pol.find("a[href]").first().attr("href") ?? null;
  const tramos: Cancelacion["tramos"] = [];
  pol.find(".cancel-table table tr").each((_, tr) => {
    const tds = $(tr).find("td");
    if (tds.length < 2) return;
    const desde = clean($(tds[0]).text());
    if (/^desde$/i.test(desde)) return; // fila de encabezado
    const hasta = clean($(tds[1]).text()) || null;
    const textoFila = clean($(tr).text());
    const sin = /sin penalizaci[oó]n/i.test(textoFila);
    const valor = sin ? 0 : parseNumero($(tds[tds.length - 1]).text());
    tramos.push({ desde, hasta, valor, sinPenalizacion: sin || valor === 0 });
  });
  return { noReembolsable, aPartirDel, url, tramos };
}
