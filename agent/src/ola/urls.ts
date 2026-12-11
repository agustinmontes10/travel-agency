/**
 * Constructores de las URLs de búsqueda de OLA (deep-links). Devuelven ruta +
 * query; el worker antepone el dominio de OLA. Sirven para navegar y también
 * como "enlace directo a OLA" en la cotización.
 */

export type Pasajeros = { adultos: number; menores?: number; infantes?: number };

const fecha = /^\d{4}-\d{2}-\d{2}$/;

function chequearFecha(nombre: string, v: string): string {
  if (!fecha.test(v)) throw new Error(`${nombre} debe ser YYYY-MM-DD (recibido "${v}")`);
  return v;
}

function chequearPax(p: Pasajeros): void {
  const todos = [p.adultos, p.menores ?? 0, p.infantes ?? 0];
  if (!todos.every((n) => Number.isInteger(n) && n >= 0) || p.adultos < 1) {
    throw new Error("Pasajeros inválidos: se necesita al menos 1 adulto y cantidades enteras");
  }
}

function query(params: Record<string, string | undefined>): string {
  // OLA usa "." y "," como separadores dentro de los valores: no se codifican.
  return Object.entries(params)
    .filter((e): e is [string, string] => e[1] !== undefined)
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
}

export type BusquedaVuelos = {
  /** Código OLA de la ciudad de salida (Buenos Aires = 281). */
  origen: string | number;
  /** Código OLA de la ciudad de llegada (Río = 2695). */
  destino: string | number;
  ida: string;
  vuelta: string;
  pasajeros: Pasajeros;
  /** Código de aerolínea para filtrar (WJ, G3…). */
  aerolinea?: string;
  /** Filtro de escalas de OLA (`seg`): 1 = directo (ver fixtures). */
  escalas?: number;
};

export function urlVuelos(b: BusquedaVuelos): string {
  chequearPax(b.pasajeros);
  const p = b.pasajeros;
  return "/buscar/aereos?" + query({
    des: `${b.origen}.${b.destino}`,
    dte: `${chequearFecha("ida", b.ida)}.${chequearFecha("vuelta", b.vuelta)}`,
    pax: `${p.adultos}.${p.menores ?? 0}.${p.infantes ?? 0}`,
    usd: "1",
    sup: b.aerolinea,
    seg: b.escalas === undefined ? undefined : String(b.escalas),
  });
}

export type BusquedaHoteles = {
  /** Código OLA de la ciudad (Río = 2695). */
  destino: string | number;
  entrada: string;
  salida: string;
  /** Cantidad de pasajeros (una habitación). */
  pasajeros: number;
};

export function urlHoteles(b: BusquedaHoteles): string {
  if (!Number.isInteger(b.pasajeros) || b.pasajeros < 1) throw new Error("pasajeros debe ser un entero >= 1");
  return "/buscar/hoteles?" + query({
    des: String(b.destino),
    dte: `${chequearFecha("entrada", b.entrada)}.${chequearFecha("salida", b.salida)}`,
    pax: String(b.pasajeros),
  });
}

/** "Ver más tarifas" de un hotel (`hotelId` = id numérico que devuelve parseHoteles). */
export function urlTarifasHotel(b: BusquedaHoteles & { hotelId: string | number }): string {
  return urlHoteles(b).replace("/buscar/hoteles?", "/buscar/tarifasHoteles?") + `&code=${b.hotelId}`;
}

export type BusquedaTraslados = {
  /** Código IATA/OLA de traslados ("RIO"). */
  destino: string;
  fecha: string;
  adultos: number;
  menores?: number;
};

export function urlTraslados(b: BusquedaTraslados): string {
  chequearPax({ adultos: b.adultos, menores: b.menores });
  return "/buscar/traslados?" + query({
    des: b.destino,
    dte: chequearFecha("fecha", b.fecha),
    pax: `${b.adultos}.${b.menores ?? 0}`,
  });
}
