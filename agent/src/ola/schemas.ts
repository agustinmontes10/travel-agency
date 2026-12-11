import { z } from "zod";

/** Dinero con la moneda tal cual la informa OLA (el bot cotiza todo en USD). */
const monto = z.number().nullable();

export const DestinoSchema = z.object({
  /** Código para armar la URL: Buenos Aires = "281"; en traslados es el IATA ("RIO"). */
  code: z.string(),
  /** Código IATA/OLA entre corchetes en la etiqueta, si lo hay ("RIO"). */
  iata: z.string().nullable(),
  nombre: z.string(),
  pais: z.string().nullable(),
  detalle: z.string().nullable(),
  /** "Destinos", "Ciudades", "Otros destinos"… (null en traslados). */
  grupo: z.string().nullable(),
  texto: z.string(),
});
export type Destino = z.infer<typeof DestinoSchema>;

/** Desglose "NETO AGENCIA | IVA | GASTO DE GESTIÓN | TOTAL A PAGAR A OLA" (hoteles y traslados). */
export const DetalleTarifaSchema = z.object({
  moneda: z.string().nullable(),
  /** NETO AGENCIA */
  netoAgencia: monto,
  ivaAPagar: monto,
  gastoGestion: monto,
  /** TOTAL A PAGAR A OLA: el neto real que paga la agencia. */
  totalAPagarAOla: monto,
  /** VENTA AGENCIA (es el precio que muestra el listado). */
  ventaAgencia: monto,
  ivaACobrar: monto,
  totalACobrarAPasajero: monto,
  comision: monto,
  rg5617: monto,
});
export type DetalleTarifa = z.infer<typeof DetalleTarifaSchema>;

export const CancelacionSchema = z.object({
  noReembolsable: z.boolean(),
  /** Texto de "Gastos de cancelación a partir del …" */
  aPartirDel: z.string().nullable(),
  url: z.string().nullable(),
  tramos: z.array(
    z.object({
      desde: z.string(),
      hasta: z.string().nullable(),
      /** Gasto de cancelación en ese tramo (0 = sin penalización). */
      valor: z.number().nullable(),
      sinPenalizacion: z.boolean(),
    }),
  ),
});
export type Cancelacion = z.infer<typeof CancelacionSchema>;

export const TarifaHotelSchema = z.object({
  regimen: z.string().nullable(),
  habitacion: z.string().nullable(),
  proveedor: z.string().nullable(),
  /** Precio del listado (= VENTA AGENCIA). NO es el neto. */
  precioListado: monto,
  /** Neto real = TOTAL A PAGAR A OLA; null si OLA no mostró el detalle. */
  netoTotal: monto,
  detalle: DetalleTarifaSchema.nullable(),
  /** Tarifa por noche (USD), si OLA la informa. */
  nochesTarifas: z.array(z.object({ noche: z.string(), tarifa: z.number() })),
  cancelacion: CancelacionSchema,
});
export type TarifaHotel = z.infer<typeof TarifaHotelSchema>;

export const HotelSchema = z.object({
  /** Id numérico de OLA (el `code` de /buscar/tarifasHoteles). */
  id: z.string(),
  nombre: z.string(),
  direccion: z.string().nullable(),
  estrellas: z.number().int().nullable(),
  zona: z.string().nullable(),
  web: z.string().nullable(),
  lat: z.number().nullable(),
  lon: z.number().nullable(),
  /** Tarifa destacada del listado (la más barata de ese hotel). */
  tarifa: TarifaHotelSchema,
});
export type Hotel = z.infer<typeof HotelSchema>;

export const ResultadoHotelesSchema = z.object({
  /** Total que informa OLA ("50 de 310"): total, y cuántos vinieron en la página. */
  totalEncontrados: z.number().int().nullable(),
  hoteles: z.array(HotelSchema),
});
export type ResultadoHoteles = z.infer<typeof ResultadoHotelesSchema>;

export const ResultadoTarifasHotelSchema = z.object({
  hotel: z.object({
    id: z.string().nullable(),
    nombre: z.string(),
    direccion: z.string().nullable(),
    estrellas: z.number().int().nullable(),
    zona: z.string().nullable(),
  }),
  totalInformado: z.number().int().nullable(),
  tarifas: z.array(TarifaHotelSchema),
});
export type ResultadoTarifasHotel = z.infer<typeof ResultadoTarifasHotelSchema>;

export const TrasladoSchema = z.object({
  /** Código de producto de OLA (RIOT336). */
  id: z.string(),
  nombre: z.string(),
  descripcion: z.string().nullable(),
  /** REGULAR / PRIVADO. */
  modalidad: z.string().nullable(),
  precioListado: monto,
  netoTotal: monto,
  detalle: DetalleTarifaSchema.nullable(),
  informacion: z.string().nullable(),
  cancelacion: CancelacionSchema,
});
export type Traslado = z.infer<typeof TrasladoSchema>;

export const ResultadoTrasladosSchema = z.object({
  totalEncontrados: z.number().int().nullable(),
  traslados: z.array(TrasladoSchema),
});
export type ResultadoTraslados = z.infer<typeof ResultadoTrasladosSchema>;

// ───────────── Vuelos ─────────────

export const EquipajeSchema = z.object({
  /** Mochila o cartera (artículo personal). */
  mochila: z.boolean(),
  /** Equipaje de mano (carry on). */
  carryOn: z.boolean(),
  /** Equipaje para despachar (valija). */
  valija: z.boolean(),
});
export type Equipaje = z.infer<typeof EquipajeSchema>;

const puntoVuelo = z.object({
  /** YYYY-MM-DD (el año se infiere: OLA no lo muestra en cada segmento). */
  fecha: z.string().nullable(),
  hora: z.string(),
  aeropuerto: z.string(),
  ciudad: z.string().nullable(),
  pais: z.string().nullable(),
  nombreAeropuerto: z.string().nullable(),
});

export const SegmentoSchema = z.object({
  vuelo: z.string().nullable(),
  operadoPor: z.string().nullable(),
  avion: z.string().nullable(),
  cabina: z.string().nullable(),
  claseReserva: z.string().nullable(),
  tarifaBase: z.string().nullable(),
  salida: puntoVuelo,
  llegada: puntoVuelo,
  duracionMin: z.number().nullable(),
});
export type Segmento = z.infer<typeof SegmentoSchema>;

export const TramoSchema = z.object({
  sentido: z.enum(["ida", "vuelta"]),
  fecha: z.string().nullable(),
  salida: z.object({ fecha: z.string().nullable(), hora: z.string(), aeropuerto: z.string() }),
  llegada: z.object({ fecha: z.string().nullable(), hora: z.string(), aeropuerto: z.string() }),
  duracionMin: z.number().nullable(),
  /** 0 = directo. */
  escalas: z.number().int(),
  aeropuertosEscala: z.array(z.string()),
  /** Tiempo total de espera en aeropuertos (minutos), si OLA lo informa. */
  esperaMin: z.number().nullable(),
  cabina: z.string().nullable(),
  /** Familia tarifaria de este tramo (BASIC, LIGHT, …). */
  familia: z.string().nullable(),
  /** Equipaje de la familia seleccionada en este tramo. */
  equipaje: EquipajeSchema,
  segmentos: z.array(SegmentoSchema),
});
export type Tramo = z.infer<typeof TramoSchema>;

export const PaxDesgloseSchema = z.object({
  /** ADL, CHD, INF */
  tipo: z.string(),
  cantidad: z.number().int(),
  /** Por pasajero. */
  tarifa: monto,
  comision: monto,
  impuestos: monto,
});

export const DesgloseVueloSchema = z.object({
  pasajeros: z.array(PaxDesgloseSchema),
  totalTarifa: monto,
  totalComision: monto,
  totalImpuestos: monto,
});
export type DesgloseVuelo = z.infer<typeof DesgloseVueloSchema>;

export const FamiliaTarifariaSchema = z.object({
  /** BASIC / LIGHT / FULL / CLASSIC… tal cual lo muestra OLA. */
  nombre: z.string(),
  /** basic / flex / gold: la variante visual de OLA. */
  variante: z.string().nullable(),
  /** Neto total a pagar a OLA por todos los pasajeros (sin gastos de gestión). */
  netoTotal: z.number(),
  netoPorPersona: z.number().nullable(),
  equipaje: EquipajeSchema,
  seleccionAsientos: z.boolean(),
  embarquePrioritario: z.boolean(),
  comida: z.boolean(),
  incluye: z.array(z.string()),
  conCostoAdicional: z.array(z.string()),
  noPermite: z.array(z.string()),
  desglose: DesgloseVueloSchema.nullable(),
  /** Es la familia que OLA tiene seleccionada por defecto en este resultado. */
  seleccionada: z.boolean(),
});
export type FamiliaTarifaria = z.infer<typeof FamiliaTarifariaSchema>;

export const VueloSchema = z.object({
  indice: z.number().int(),
  /** Id de la reserva/oferta en OLA (sale del name de los radios de tramo). */
  ofertaId: z.string().nullable(),
  /** Código de aerolínea (LA, G3, WJ, AR…). */
  aerolinea: z.string().nullable(),
  /** NDC / Amadeus… */
  origenTarifa: z.string().nullable(),
  /**
   * Si OLA lo muestra con el filtro aplicado (p. ej. &sup=G3). La página
   * carga todos los resultados y oculta los que no coinciden.
   */
  visible: z.boolean(),
  moneda: z.string().nullable(),
  ida: TramoSchema,
  vuelta: TramoSchema.nullable(),
  /** Todas las familias tarifarias (con su propio neto y equipaje). */
  familias: z.array(FamiliaTarifariaSchema),
  /** Índice en `familias` de la seleccionada por OLA, o -1. */
  familiaSeleccionada: z.number().int(),
  /** Neto total de la familia seleccionada ("Neto Total a pagar"), en la moneda de la búsqueda. */
  netoTotal: z.number().nullable(),
  netoPorPersona: z.number().nullable(),
  pasajeros: z.number().int(),
  desglose: DesgloseVueloSchema.nullable(),
  /** "07 Dic 2026, 00:43 hs." si OLA informa vencimiento de emisión. */
  vencimientoEmision: z.string().nullable(),
  emisionInmediata: z.boolean(),
  /** "TARIFA NETA DE OPERADOR, REQUIERE SERVICIOS TERRESTRES". */
  requiereServiciosTerrestres: z.boolean(),
  condiciones: z.array(z.string()),
});
export type Vuelo = z.infer<typeof VueloSchema>;

export const ResultadoVuelosSchema = z.object({
  vuelos: z.array(VueloSchema),
});
export type ResultadoVuelos = z.infer<typeof ResultadoVuelosSchema>;
