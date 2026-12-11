import { load, clean } from "./util.ts";
import { ParseError } from "./errores.ts";
import { DestinoSchema, type Destino } from "./schemas.ts";

type Item = { Code: string | number; Label?: string; Text?: string };

function aDestino(item: Item, grupo: string | null): Destino {
  const $ = load(`<div id="r">${item.Label ?? ""}</div>`);
  const iata = clean($("i").first().text()).replace(/^\[|\]$/g, "") || null;
  const sub = $(".sub").first();
  const pais = clean(sub.find("b").first().text()) || null;
  const subTxt = clean(sub.text());
  const detalle = pais ? clean(subTxt.replace(pais, "").replace(/^•\s*/, "")) || null : subTxt || null;
  $("i").remove();
  const nombre = clean($(".txt").first().text()) || clean(item.Text?.split("•")[0]);
  return DestinoSchema.parse({
    code: String(item.Code),
    iata,
    nombre,
    pais,
    detalle,
    grupo,
    texto: clean(item.Text) || nombre,
  });
}

/**
 * Respuesta JSON del autocompletado de OLA (POST /buscar/{aereos,hoteles,traslados}
 * con `q=`). Aéreos y hoteles vienen en `groups[].Items[]`; traslados en `items[]`.
 */
export function parseAutocompletado(json: string | unknown): Destino[] {
  const data = (typeof json === "string" ? JSON.parse(json) : json) as {
    status?: string;
    groups?: { Name?: string; Items?: Item[] }[];
    items?: Item[];
  };
  if (data.status && data.status !== "OK") throw new ParseError("autocompletado", "estructura", `status ${data.status}`);
  const out: Destino[] = [];
  for (const g of data.groups ?? []) for (const it of g.Items ?? []) out.push(aDestino(it, g.Name ?? null));
  for (const it of data.items ?? []) out.push(aDestino(it, null));
  return out;
}
