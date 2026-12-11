import { load, clean, type Sel } from "./util.ts";
import { leerCancelacion, leerDetalleTarifa, leerPrecioListado } from "./comun.ts";
import { requerir, validar, verificarPagina } from "./errores.ts";
import { ResultadoTrasladosSchema, type ResultadoTraslados } from "./schemas.ts";

/**
 * Listado de traslados (`/buscar/traslados`). El neto sale de la tabla
 * "TOTAL A PAGAR A OLA"; `precioListado` es la venta. Si OLA no embebió el
 * desglose, `netoTotal` queda en null (nunca se usa el precio de venta como neto).
 */
export function parseTraslados(html: string): ResultadoTraslados {
  const $ = load(html);
  const traslados: ResultadoTraslados["traslados"] = [];
  verificarPagina($, "traslados", [".transfer"]);
  $(".transfer").each((_, el) => {
    const t = $(el);
    const tarifa: Sel = t.find(".trasladotarifa").first();
    const detalle = leerDetalleTarifa($, tarifa);
    const id = requerir("traslados", "id del traslado", (t.attr("id") ?? "").replace(/^transfer-/, ""), "un traslado");
    const modal = id ? $(`.traslados-modal-${id}`).first() : t.find(".traslados-modal-info");
    const info = clean(modal.find(".info").first().text()).replace(/^Información adicional\s*/i, "") || null;
    traslados.push({
      id,
      nombre: clean(t.find(".transfer-info .nombre").first().text()),
      descripcion: clean(t.find(".transfer-info .descripcion").first().text()) || null,
      modalidad: clean(t.find(".basetarifa").first().text()) || null,
      precioListado: leerPrecioListado(tarifa),
      netoTotal: detalle?.totalAPagarAOla ?? null,
      detalle,
      informacion: info,
      cancelacion: leerCancelacion($, tarifa),
    });
  });
  const total = clean($("body").text()).match(/(\d+)\s+traslados encontrados/i)?.[1];
  return validar("traslados", () => ResultadoTrasladosSchema.parse({ totalEncontrados: total ? Number(total) : null, traslados }));
}
