import type { QuoteRequestInput } from "./schemas";

const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/** "2027-01-12" → "12/01/2027" */
function formatDate(value: string) {
  const [y, m, d] = value.split("-");
  return y && m && d ? `${d}/${m}/${y}` : value;
}

/** "2027-01" → "enero 2027" */
function formatMonth(value: string) {
  const [y, m] = value.split("-");
  const name = MONTHS[Number(m) - 1];
  return y && name ? `${name} ${y}` : value;
}

function plural(n: number, singular: string, pluralForm: string) {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}

function describeDates(data: QuoteRequestInput) {
  if (data.dateFlexibility === "Solo sé el mes") {
    return data.month ? `${formatMonth(data.month)} (solo sé el mes)` : "Solo sé el mes";
  }
  const parts = [
    data.departure && `salida ${formatDate(data.departure)}`,
    data.returnDate && `regreso ${formatDate(data.returnDate)}`,
  ].filter(Boolean);
  const flex = data.dateFlexibility ? data.dateFlexibility.toLowerCase() : "";
  if (parts.length === 0) return flex ? capitalize(flex) : "";
  return flex ? `${parts.join(" · ")} (${flex})` : parts.join(" · ");
}

function describeTravelers(data: QuoteRequestInput) {
  let text = plural(data.adults, "adulto", "adultos");
  if (data.minors > 0) {
    text += `, ${plural(data.minors, "menor", "menores")}`;
    if (data.minorsAges) text += ` (edades: ${data.minorsAges})`;
  }
  return text;
}

function describeTripTypes(data: QuoteRequestInput) {
  return data.tripTypes
    .map((t) => (t === "Otro" && data.tripTypeOther ? `Otro: ${data.tripTypeOther}` : t))
    .join(", ");
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Arma el texto del WhatsApp con formato (*negrita*) y omite lo que quedó vacío. */
export function buildQuoteRequestMessage(data: QuoteRequestInput) {
  const rows: [string, string][] = [
    ["Nombre", data.name],
    ["WhatsApp", data.phone],
    ["Destino", data.destination],
    ["Fechas", describeDates(data)],
    ["Duración", data.duration],
    ["Viajan", describeTravelers(data)],
    ["Tipo de viaje", describeTripTypes(data)],
    ["Alojamiento", data.accommodation.join(", ")],
    ["Comidas", data.meals.join(", ")],
    ["Presupuesto", data.budget],
    ["Comentarios", data.notes],
  ];

  const body = rows
    .filter(([, value]) => value)
    .map(([label, value]) => `*${label}:* ${value}`)
    .join("\n");

  return `¡Hola! Quiero pedir una cotización 🌎\n\n${body}`;
}

export function buildQuoteRequestUrl(phone: string, data: QuoteRequestInput) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(buildQuoteRequestMessage(data))}`;
}
