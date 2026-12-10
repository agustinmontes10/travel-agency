import { load, clean, parseNumero, type Doc, type Sel } from "./util.ts";
import { leerCancelacion, leerDetalleTarifa, leerPrecioListado } from "./comun.ts";
import { ParseError, requerir, validar, verificarPagina } from "./errores.ts";
import {
  ResultadoHotelesSchema,
  ResultadoTarifasHotelSchema,
  type ResultadoHoteles,
  type ResultadoTarifasHotel,
  type TarifaHotel,
} from "./schemas.ts";

/** Tarifa de un hotel a partir del bloque que contiene `.instalaciones` (régimen/habitación) y el detalle. */
function leerTarifa($: Doc, bloque: Sel, instalaciones: Sel = bloque): TarifaHotel {
  const detalle = leerDetalleTarifa($, bloque);
  const noches: TarifaHotel["nochesTarifas"] = [];
  bloque.find(".tarifas-diarias table").each((_, t) => {
    const filas = $(t).find("tr").toArray();
    if (filas.length < 2) return;
    const fechas = $(filas[0]).find("td").toArray().slice(1).map((c) => clean($(c).text()));
    const valores = $(filas[1]).find("td").toArray().slice(1).map((c) => parseNumero($(c).text()));
    fechas.forEach((noche, i) => {
      const tarifa = valores[i];
      if (tarifa !== null && tarifa !== undefined) noches.push({ noche, tarifa });
    });
  });
  return {
    regimen: clean(instalaciones.find("li.rp").first().text()) || null,
    habitacion: clean(instalaciones.find("li.th").first().text()) || null,
    proveedor: clean(bloque.find(".carrito > div > b, .carrito > div b").last().text()) || null,
    precioListado: leerPrecioListado(bloque),
    netoTotal: detalle?.totalAPagarAOla ?? null,
    detalle,
    nochesTarifas: noches,
    cancelacion: leerCancelacion($, bloque),
  };
}

function leerInfoHotel($: Doc, hotel: Sel) {
  const info = hotel.find(".hotel-info").first();
  const mapa = info.find(".ver-mapa button").attr("onclick") ?? "";
  const id = mapa.match(/'h(\d+)'/)?.[1] ?? hotel.find(".toggle-tarifas").attr("onclick")?.match(/,\s*(\d+)\)/)?.[1] ?? null;
  const web = info.find(".acciones a[href]").attr("href") ?? null;
  const estrellas = info.find(".categoria .estrella").length || null;
  return {
    id,
    nombre: clean(info.find(".nombre").first().text()),
    direccion: clean(info.find(".descripcion").first().text()) || null,
    estrellas,
    zona: clean(info.find(".zona").first().text()) || null,
    web,
  };
}

function leerMapa($: Doc): Record<string, { lat?: string; lon?: string; category?: number }> {
  const raw = $("textarea[name=map_locations]").first().text();
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/**
 * Listado de hoteles (`/buscar/hoteles`). Cada hotel trae su tarifa destacada
 * (la más barata) con el detalle neto embebido. El precio del listado es la
 * VENTA; el neto es `tarifa.netoTotal` (TOTAL A PAGAR A OLA).
 */
export function parseHoteles(html: string): ResultadoHoteles {
  const $ = load(html);
  const mapa = leerMapa($);
  const hoteles: ResultadoHoteles["hoteles"] = [];
  verificarPagina($, "hoteles", [".hotel-info"]);
  $(".hotel").each((_, el) => {
    const hotel = $(el);
    if (!hotel.find(".hotel-info").length || !hotel.find(".hotel-tarifa").length) return;
    const info = leerInfoHotel($, hotel);
    requerir("hoteles", "id del hotel", info.id, `el hotel "${info.nombre}"`);
    if (!info.id) return;
    const m = mapa[`h${info.id}`];
    hoteles.push({
      ...info,
      id: info.id,
      lat: m?.lat ? Number(m.lat) : null,
      lon: m?.lon ? Number(m.lon) : null,
      // la categoría del mapa es más fiable que contar íconos cuando falta
      estrellas: info.estrellas ?? (m?.category ?? null),
      tarifa: leerTarifa($, hotel.find(".hotel-tarifa").first(), hotel.find(".hotel-info").first()),
    });
  });
  const total = clean($("body").text()).match(/de\s+(\d+)\s+hoteles encontrados/i)?.[1];
  return validar("hoteles", () => ResultadoHotelesSchema.parse({ totalEncontrados: total ? Number(total) : null, hoteles }));
}

/**
 * Respuesta del XHR "Ver más tarifas" (`/buscar/tarifasHoteles`): empieza con
 * `{"status":"OK"}` seguido de HTML. Devuelve todas las tarifas del hotel
 * (la destacada de la cabecera + las habitaciones).
 */
export function parseTarifasHotel(respuesta: string): ResultadoTarifasHotel {
  const m = respuesta.match(/^\s*\{[^}]*"status"\s*:\s*"([^"]+)"[^}]*\}/);
  if (m && m[1] !== "OK") throw new ParseError("tarifasHotel", "estructura", `status ${m[1]}`);
  const html = m ? respuesta.slice(m[0].length) : respuesta;
  const $ = load(html);
  verificarPagina($, "tarifasHotel", [".hotel-info"]);
  const cab = $(".hotel").first();
  requerir("tarifasHotel", "cabecera del hotel", cab.find(".hotel-info").length ? true : null, "la respuesta");
  const info = leerInfoHotel($, cab);
  const tarifas: TarifaHotel[] = [];
  const destacada = cab.find(".hotel-tarifa").first();
  if (destacada.length) tarifas.push(leerTarifa($, destacada, cab.find(".hotel-info").first()));
  $(".habitacion").each((_, el) => {
    tarifas.push(leerTarifa($, $(el)));
  });
  const total = $("#contador_tarifas").attr("data-total");
  return validar("tarifasHotel", () => ResultadoTarifasHotelSchema.parse({
    hotel: {
      id: info.id,
      nombre: info.nombre,
      direccion: info.direccion,
      estrellas: info.estrellas,
      zona: info.zona,
    },
    totalInformado: total ? Number(total) : null,
    tarifas,
  }));
}

