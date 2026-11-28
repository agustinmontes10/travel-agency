import { z } from "zod";

/* Opciones del formulario: el label es también el valor que viaja en el mensaje. */
export const DATE_FLEXIBILITY = ["Fechas exactas", "Puedo moverme unos días", "Solo sé el mes"] as const;
export const TRIP_TYPES = [
  "Playa",
  "Ciudad",
  "Naturaleza y aventura",
  "Luna de miel",
  "En familia",
  "Crucero",
  "Nieve",
  "Otro",
] as const;
export const ACCOMMODATION = [
  "Económico",
  "Intermedio (3★)",
  "Superior (4★)",
  "Lujo (5★)",
  "Me da igual",
] as const;
export const MEAL_PLANS = [
  "Solo alojamiento",
  "Con desayuno",
  "Media pensión",
  "All inclusive",
  "Me da igual",
] as const;

/** Opción que, al elegirse, deselecciona el resto (y viceversa). */
export const INDIFFERENT = "Me da igual";

const optionalText = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`);

export const quoteRequestSchema = z
  .object({
    name: z.string().trim().min(2, "Contanos tu nombre").max(80, "Máximo 80 caracteres"),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[\d\s()-]{6,20}$/, "Ingresá un número válido (ej: 2983 123456)"),
    destination: z.string().trim().min(2, "Contanos a dónde te gustaría ir").max(120, "Máximo 120 caracteres"),
    dateFlexibility: z.enum(DATE_FLEXIBILITY).nullable(),
    departure: z.string(),
    returnDate: z.string(),
    month: z.string(),
    duration: optionalText(60),
    adults: z.number().int().min(1, "Tiene que viajar al menos un adulto").max(30),
    minors: z.number().int().min(0).max(30),
    minorsAges: optionalText(80),
    tripTypes: z.array(z.enum(TRIP_TYPES)),
    tripTypeOther: optionalText(80),
    accommodation: z.array(z.enum(ACCOMMODATION)),
    meals: z.array(z.enum(MEAL_PLANS)),
    budget: optionalText(80),
    notes: optionalText(1000),
  })
  .superRefine((data, ctx) => {
    // Los inputs de fecha devuelven "YYYY-MM-DD", así que comparar strings alcanza.
    if (data.departure && data.returnDate && data.returnDate < data.departure) {
      ctx.addIssue({
        code: "custom",
        path: ["returnDate"],
        message: "La vuelta no puede ser antes de la salida",
      });
    }
    if (data.minors > 0 && !data.minorsAges) {
      ctx.addIssue({
        code: "custom",
        path: ["minorsAges"],
        message: "Contanos las edades de los menores",
      });
    }
  });

export type QuoteRequestInput = z.infer<typeof quoteRequestSchema>;
export type QuoteRequestField = keyof QuoteRequestInput;

export const EMPTY_QUOTE_REQUEST: QuoteRequestInput = {
  name: "",
  phone: "",
  destination: "",
  dateFlexibility: null,
  departure: "",
  returnDate: "",
  month: "",
  duration: "",
  adults: 2,
  minors: 0,
  minorsAges: "",
  tripTypes: [],
  tripTypeOther: "",
  accommodation: [],
  meals: [],
  budget: "",
  notes: "",
};
