import {
  load, clean, parseDinero, parseNumero, parseFechaLarga, parseDiaMesAbrev, parseDuracionMin, iso, redondear2,
  type Doc, type Sel,
} from "./util.ts";
import { requerir, validar, verificarPagina } from "./errores.ts";
import {
  ResultadoVuelosSchema,
  type DesgloseVuelo, type Equipaje, type FamiliaTarifaria, type Segmento, type Tramo, type Vuelo,
  type ResultadoVuelos,
} from "./schemas.ts";

const flag = (v: string | undefined) => v === "1";

function equipajeDeFlags(el: Sel): Equipaje {
  return {
    mochila: flag(el.attr("data-moc")),
    carryOn: flag(el.attr("data-con")),
    valija: flag(el.attr("data-chk")),
  };
}

/** Tabla "TIPO DE PAX | TARIFA | COMISIÓN | IMPUESTOS" del detalle de tarifa. */
function leerDesglose($: Doc, cont: Sel): DesgloseVuelo | null {
  const tabla = cont.find("table.desglose").first();
  if (!tabla.length) return null;
  const pasajeros: DesgloseVuelo["pasajeros"] = [];
  let totales = { tarifa: null as number | null, comision: null as number | null, impuestos: null as number | null };
  tabla.find("tr").each((_, tr) => {
    const tds = $(tr).find("td");
    if (tds.length < 4 || $(tr).hasClass("desglose-head")) return;
    const n = (i: number) => parseDinero($(tds[i]).text()).monto;
    if ($(tr).hasClass("desglose-total")) {
      totales = { tarifa: n(1), comision: n(2), impuestos: n(3) };
      return;
    }
    const m = clean($(tds[0]).text()).match(/([A-Z]{3})\s*x\s*(\d+)/i);
    if (!m) return;
    pasajeros.push({ tipo: m[1].toUpperCase(), cantidad: Number(m[2]), tarifa: n(1), comision: n(2), impuestos: n(3) });
  });
  return { pasajeros, totalTarifa: totales.tarifa, totalComision: totales.comision, totalImpuestos: totales.impuestos };
}

function totalPasajeros(d: DesgloseVuelo | null): number {
  return d ? d.pasajeros.reduce((a, p) => a + p.cantidad, 0) : 0;
}

function leerPunto($: Doc, f: Sel, fecha: string | null) {
  const des = clean(f.find(".des div").first().text());
  const m = des.match(/(\d{1,2}:\d{2})\s+([A-Z]{3})/);
  const dm = parseDiaMesAbrev(f.find(".des small").first().text());
  return {
    hora: m?.[1] ?? "",
    aeropuerto: m?.[2] ?? "",
    diaMes: dm,
    ciudad: clean(f.find("a.city").first().text()) || null,
    pais: clean(f.find("a.country").first().text()) || null,
    nombreAeropuerto: clean(f.find("a.station").first().text()) || null,
    fechaBase: fecha,
  };
}

/** Completa el año de un "día/mes" a partir de una fecha base YYYY-MM-DD, sin retroceder en el tiempo. */
function fechaConAnio(base: string | null, dm: { dia: number; mes: number } | null, previa: string | null): string | null {
  if (!dm) return null;
  const ref = previa ?? base;
  if (!ref) return null;
  let anio = Number(ref.slice(0, 4));
  const candidata = iso(anio, dm.mes, dm.dia);
  if (candidata < ref) anio += 1;
  return iso(anio, dm.mes, dm.dia);
}

function leerSegmentos($: Doc, bloque: Sel, fechaTramo: string | null): Segmento[] {
  const segs: Segmento[] = [];
  let previa: string | null = fechaTramo;
  bloque.find(".segmentos .seg").each((_, el) => {
    const seg = $(el);
    const inf = seg.find(".inf > div").last();
    const partes = clean(inf.text()).split(" - ").map(clean);
    const buscar = (re: RegExp) => partes.map((p) => p.match(re)?.[1]).find(Boolean) ?? null;
    const fs = seg.find(".det .l .f");
    const dep = leerPunto($, fs.eq(0), fechaTramo);
    const arr = leerPunto($, fs.eq(1), fechaTramo);
    const fechaDep = fechaConAnio(fechaTramo, dep.diaMes, previa);
    previa = fechaDep ?? previa;
    const fechaArr = fechaConAnio(fechaTramo, arr.diaMes, previa);
    previa = fechaArr ?? previa;
    const claseReserva = partes.find((p) => /^[A-Z]$/.test(p)) ?? null;
    const resto = ({ diaMes: _d, fechaBase: _b, ...p }: typeof dep) => p;
    segs.push({
      vuelo: buscar(/Vuelo n[°º]?\s*(\S+)/i),
      operadoPor: buscar(/Operado por\s+(.+)/i),
      avion: buscar(/Modelo de avi[oó]n\s+(\S+)/i),
      cabina: partes.find((p) => /econ[oó]mic|business|ejecutiv|primera|premium/i.test(p)) ?? null,
      claseReserva,
      tarifaBase: clean(seg.find(".bf-seg-fare-basis").first().text()) || null,
      salida: { fecha: fechaDep, ...resto(dep) },
      llegada: { fecha: fechaArr, ...resto(arr) },
      duracionMin: parseDuracionMin(seg.find(".r .time").first().text()),
    });
  });
  return segs;
}

function leerTramo($: Doc, grupo: Sel, sentido: "ida" | "vuelta"): Tramo | null {
  const bloque = grupo.find(".bf-tramo-block").first();
  const tramo = bloque.find(".tramo").first();
  if (!tramo.length) return null;
  const fecha = parseFechaLarga(grupo.find(".title span").first().text());
  const sal = clean(tramo.find(".des").eq(0).find("div").first().text()).match(/(\d{1,2}:\d{2})\s+([A-Z]{3})/);
  const lle = clean(tramo.find(".des").eq(1).find("div").first().text()).match(/(\d{1,2}:\d{2})\s+([A-Z]{3})/);
  const nme = clean(tramo.find(".escalas .nme").text());
  const escalas = /directo/i.test(nme) ? 0 : Number(nme.match(/(\d+)/)?.[1] ?? 0);
  const segmentos = leerSegmentos($, bloque, fecha);
  const ultima = segmentos[segmentos.length - 1];
  const iconos = tramo.find(".equipaje .icons");
  const on = (c: string) => iconos.find(`.bagi.${c}`).first().hasClass("on");
  return {
    sentido,
    fecha,
    salida: { fecha: segmentos[0]?.salida.fecha ?? fecha, hora: sal?.[1] ?? "", aeropuerto: sal?.[2] ?? "" },
    llegada: { fecha: ultima?.llegada.fecha ?? null, hora: lle?.[1] ?? "", aeropuerto: lle?.[2] ?? "" },
    duracionMin: parseDuracionMin(tramo.find(".time div").first().text()),
    escalas,
    aeropuertosEscala: tramo.find(".escalas .ln [data-over]").map((_, e) => $(e).attr("data-over") ?? "").get().filter(Boolean),
    esperaMin: parseDuracionMin(bloque.find(".finfo .wait b").first().text()),
    cabina: clean(tramo.find(".cabin-names").first().text()) || null,
    familia: clean(tramo.find(".brand-name").first().text()) || null,
    equipaje: { mochila: on("hand"), carryOn: on("carry"), valija: on("bag") },
    segmentos,
  };
}

function listaGrupo($: Doc, cont: Sel, titulo: RegExp): string[] {
  const out: string[] = [];
  cont.find(".bf-tramo-card-group").each((_, g) => {
    if (titulo.test(clean($(g).find(".bf-tramo-card-group-title").first().text()))) {
      $(g).find(".bf-item").each((_, it) => void out.push(clean($(it).text())));
    }
  });
  return out;
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function parseJsonAttr<T>(raw: string | undefined): T | null {
  if (!raw) return null;
  for (const intento of [raw, safeDecode(raw)]) {
    try {
      return JSON.parse(intento) as T;
    } catch {
      /* probar la siguiente variante */
    }
  }
  return null;
}

function leerFamilias($: Doc, vuelo: Sel, netoVuelo: number | null, pax: number): FamiliaTarifaria[] {
  const familias: FamiliaTarifaria[] = [];
  vuelo.find(".bf-upsell-block").each((_, el) => {
    const b = $(el);
    const precios = parseJsonAttr<Record<string, { dataPrice?: number }>>(b.attr("data-bf-currency-prices"));
    const neto = Object.values(precios ?? {})[0]?.dataPrice ?? parseNumero(b.attr("data-bf-vuelo-data-price"));
    if (neto === null || neto === undefined) return;
    const com = parseJsonAttr<Record<string, string>>(b.attr("data-bf-com-by-currency"));
    const desglose = com ? leerDesglose($, load(safeDecode(Object.values(com)[0] ?? ""))("body")) : null;
    const seccion = (titulo: RegExp): string[] =>
      b.find(".bf-upsell-block__section").toArray()
        .filter((sec) => titulo.test(clean($(sec).find(".bf-upsell-block__section-title").text())))
        .flatMap((sec) => $(sec).find(".bf-upsell-block__txt").toArray().map((t) => clean($(t).text())));
    familias.push({
      nombre: clean(b.find(".bf-upsell-block__title").first().text()),
      variante: b.attr("data-bf-upsell-variant") ?? null,
      netoTotal: neto,
      netoPorPersona: pax ? redondear2(neto / pax) : null,
      equipaje: equipajeDeFlags(b),
      seleccionAsientos: flag(b.attr("data-sea")),
      embarquePrioritario: flag(b.attr("data-pri")),
      comida: flag(b.attr("data-mel")),
      incluye: seccion(/incluye/i),
      conCostoAdicional: seccion(/costo adicional/i),
      noPermite: seccion(/no permite/i),
      desglose,
      seleccionada: netoVuelo !== null && Math.abs(neto - netoVuelo) < 0.005,
    });
  });
  return familias;
}

const BOILERPLATE = /Para la compra de tus vuelos.*?lo requiera\.?/is;

function leerVuelo($: Doc, el: Sel, indice: number): Vuelo {
  const grupos = el.find(".bf-tramo-group");
  const ida = requerir("vuelos", "tramo de ida", grupos.length ? leerTramo($, grupos.eq(0), "ida") : null, `el resultado #${indice}`);
  const vuelta = grupos.length > 1 ? leerTramo($, grupos.eq(1), "vuelta") : null;

  const tarifa = el.find(".tarifa").first();
  const desglose = leerDesglose($, tarifa);
  const pax = totalPasajeros(desglose);
  const netoTxt = clean(tarifa.find(".tarifa-total").first().text());
  const netoVisible = parseDinero(netoTxt.replace(/^.*?Neto Total a pagar/i, "")).monto ?? parseDinero(tarifa.find(".tot .v").first().text()).monto;
  const dataPrice = parseNumero(el.attr("data-price"));
  const netoTotal = requerir("vuelos", "neto total", dataPrice ?? netoVisible, `el resultado #${indice}`);
  const moneda = parseDinero(tarifa.find(".tot .v").first().text()).moneda;

  let familias = leerFamilias($, el, netoTotal, pax);
  if (!familias.length && netoTotal !== null) {
    // Resultados sin "upsell": una única familia, la del propio tramo.
    familias = [{
      nombre: ida.familia ?? "",
      variante: null,
      netoTotal,
      netoPorPersona: pax ? redondear2(netoTotal / pax) : null,
      equipaje: equipajeDeFlags(el),
      seleccionAsientos: flag(el.attr("data-sea")),
      embarquePrioritario: flag(el.attr("data-pri")),
      comida: flag(el.attr("data-mel")),
      incluye: [], conCostoAdicional: [], noPermite: [],
      desglose,
      seleccionada: true,
    }];
  }
  const sel = familias.findIndex((f) => f.seleccionada);

  const vto = clean(el.find(".vto").first().text());
  const venc = vto.match(/Vencimiento de emisi[oó]n\s*(.+)$/i)?.[1] ?? null;
  const msj = clean(el.find(".mensajes").first().text()).replace(BOILERPLATE, "").trim();
  const condiciones = msj.split(/(?<=\.)\s+/).map(clean).filter(Boolean);
  const todo = `${vto} ${msj}`;
  const radio = el.find("input[type=radio][name^=tramo_]").first().attr("name") ?? "";

  return {
    indice,
    ofertaId: radio.match(/^tramo_([0-9a-f]+)_/i)?.[1] ?? null,
    aerolinea: el.attr("data-carrier") ?? null,
    origenTarifa: clean(tarifa.find(".tot .logo").first().text()) || null,
    visible: !/display:\s*none/i.test(el.attr("style") ?? ""),
    moneda,
    ida,
    vuelta,
    familias,
    familiaSeleccionada: sel,
    netoTotal,
    netoPorPersona: netoTotal !== null && pax ? redondear2(netoTotal / pax) : null,
    pasajeros: pax,
    desglose,
    vencimientoEmision: venc ? clean(venc) : null,
    emisionInmediata: /emisi[oó]n inmediata/i.test(todo),
    requiereServiciosTerrestres: /servicios terrestres/i.test(todo),
    condiciones,
  };
}

/**
 * Resultados de vuelos (`/buscar/aereos`). Devuelve TODOS los resultados que
 * trae la página (incluidos los que OLA oculta por el filtro de aerolínea /
 * escalas): usar `visible` para respetar el filtro de la búsqueda.
 *
 * Precios: `netoTotal` es "Neto Total a pagar" (tarifa + impuestos − comisión,
 * sin gastos de gestión) para todos los pasajeros; cada familia tarifaria
 * (BASIC, LIGHT, FULL…) trae su propio neto y equipaje.
 */
export function parseVuelos(html: string): ResultadoVuelos {
  const $ = load(html);
  const vuelos: Vuelo[] = [];
  verificarPagina($, "vuelos", [".vuelo"]);
  $(".vuelo").each((i, el) => {
    vuelos.push(leerVuelo($, $(el), i));
  });
  return validar("vuelos", () => ResultadoVuelosSchema.parse({ vuelos }));
}
