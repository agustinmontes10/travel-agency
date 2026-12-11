import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixtures.ts";
import {
  ParseError, parseAutocompletado, parseHoteles, parseTarifasHotel, parseTraslados, parseVuelos,
  urlHoteles, urlTarifasHotel, urlTraslados, urlVuelos,
} from "./index.ts";
import { parseNumero } from "./util.ts";

test("parseNumero entiende es-AR y decimales con punto", () => {
  assert.equal(parseNumero("USD 1.234,56"), 1234.56);
  assert.equal(parseNumero("USD 92"), 92);
  assert.equal(parseNumero("101.79"), 101.79);
  assert.equal(parseNumero("1.234.567"), 1234567);
  assert.equal(parseNumero("sin número"), null);
});

test("autocompletado de vuelos: Buenos Aires = 281", () => {
  const r = parseAutocompletado(fixture("autocompletado-aereos-bue.json"));
  const ba = r.find((d) => d.code === "281");
  assert.ok(ba);
  assert.equal(ba.iata, "BUE");
  assert.equal(ba.nombre, "Buenos Aires");
  assert.equal(ba.pais, "Argentina");
  assert.equal(ba.grupo, "Destinos");
});

test("autocompletado de vuelos: Río = 2695 y distingue ciudades homónimas", () => {
  const r = parseAutocompletado(fixture("autocompletado-aereos-rio.json"));
  assert.equal(r[0].code, "2695");
  assert.equal(r[0].iata, "RIO");
  assert.equal(r[0].nombre, "Río de Janeiro");
  assert.equal(r[0].pais, "Brasil");
});

test("autocompletado de hoteles y traslados (traslados usan IATA como código)", () => {
  const h = parseAutocompletado(fixture("autocompletado-hoteles-rio.json"));
  assert.equal(h[0].code, "2695");
  assert.equal(h[0].grupo, "Ciudades");
  assert.equal(h[0].iata, null);
  const t = parseAutocompletado(fixture("autocompletado-traslados-rio.json"));
  assert.deepEqual(t.map((d) => d.code), ["RIO", "GIG"]);
  assert.equal(t[0].grupo, null);
});

test("hoteles: 50 de 310, neto = TOTAL A PAGAR A OLA y no el precio del listado", () => {
  const r = parseHoteles(fixture("hoteles-rio.html.gz"));
  assert.equal(r.totalEncontrados, 310);
  assert.equal(r.hoteles.length, 50);
  const h = r.hoteles.find((x) => x.id === "438286");
  assert.ok(h);
  assert.equal(h.nombre, "Hotel Atlantico Copacabana");
  assert.equal(h.estrellas, 4);
  assert.equal(h.zona, "Copacabana – Leme");
  assert.equal(h.tarifa.regimen, "Desayuno");
  assert.equal(h.tarifa.habitacion, "Double luxury");
  assert.equal(h.tarifa.precioListado, 712.55);
  assert.equal(h.tarifa.netoTotal, 628.06);
  assert.equal(h.tarifa.detalle?.netoAgencia, 612.79);
  assert.equal(h.tarifa.detalle?.ivaAPagar, 5.99);
  assert.equal(h.tarifa.detalle?.gastoGestion, 9.28);
  assert.equal(h.tarifa.detalle?.ventaAgencia, 712.55);
  assert.equal(h.tarifa.detalle?.totalACobrarAPasajero, 748.76);
  assert.equal(h.tarifa.detalle?.comision, 99.76);
  assert.equal(h.tarifa.proveedor, "HotelBeds");
  assert.equal(h.tarifa.nochesTarifas.length, 7);
  assert.equal(h.tarifa.nochesTarifas[0].tarifa, 101.79);
  assert.equal(h.lat, -22.9669334);
  assert.equal(h.lon, -43.186189);
  assert.equal(h.tarifa.cancelacion.noReembolsable, false);
  assert.equal(h.tarifa.cancelacion.tramos.length, 2);
  assert.equal(h.tarifa.cancelacion.tramos[0].valor, 101.79);
  assert.equal(h.tarifa.cancelacion.tramos[1].sinPenalizacion, true);
});

test("hoteles: nunca se usa la venta como neto y el neto es menor que la venta", () => {
  const r = parseHoteles(fixture("hoteles-rio.html.gz"));
  for (const h of r.hoteles) {
    assert.ok(h.nombre);
    const { netoTotal, precioListado } = h.tarifa;
    if (netoTotal !== null && precioListado !== null) assert.ok(netoTotal < precioListado, h.nombre);
  }
  assert.ok(r.hoteles.filter((h) => h.tarifa.netoTotal !== null).length >= 45);
  assert.ok(r.hoteles.some((h) => h.tarifa.cancelacion.noReembolsable));
  assert.ok(r.hoteles.every((h) => h.lat !== null && h.lon !== null) || r.hoteles.some((h) => h.lat !== null));
});

test("tarifas de un hotel: 99 tarifas (cabecera + habitaciones) con su neto", () => {
  const r = parseTarifasHotel(fixture("hotel-tarifas-augustos-12176.html"));
  assert.equal(r.hotel.id, "12176");
  assert.equal(r.hotel.nombre, "Augusto's Copacabana Hotel");
  assert.equal(r.hotel.estrellas, 3);
  assert.equal(r.totalInformado, 99);
  assert.equal(r.tarifas.length, 99);
  assert.equal(r.tarifas[0].netoTotal, 586.41);
  assert.equal(r.tarifas[0].precioListado, 665.29);
  assert.equal(r.tarifas[0].habitacion, "Gemelo estándar");
  assert.equal(r.tarifas[1].habitacion, "Doble estándar");
  assert.equal(r.tarifas[1].netoTotal, 586.41);
  assert.equal(r.tarifas[2].netoTotal, 607.05);
  assert.ok(r.tarifas.every((t) => t.netoTotal !== null && t.netoTotal < (t.precioListado ?? 0)));
  assert.ok(r.tarifas.every((t) => t.regimen && t.habitacion));
  assert.ok(r.tarifas.some((t) => t.proveedor === "Tourmed"));
});

test("tarifas de un hotel: respuesta con status distinto de OK falla", () => {
  assert.throws(() => parseTarifasHotel('{"status":"ERROR"}<div></div>'));
});

test("traslados: 65 informados, neto de OLA y sin inventar neto cuando falta", () => {
  const r = parseTraslados(fixture("traslados-rio.html"));
  assert.equal(r.totalEncontrados, 65);
  assert.equal(r.traslados.length, 50);
  const t = r.traslados.find((x) => x.id === "RIOT316");
  assert.ok(t);
  assert.equal(t.modalidad, "REGULAR");
  assert.equal(t.precioListado, 138);
  assert.equal(t.netoTotal, 123.58);
  assert.equal(t.detalle?.netoAgencia, 118.68);
  assert.equal(t.detalle?.comision, 19.32);
  assert.equal(t.cancelacion.tramos.length, 2);
  assert.equal(t.cancelacion.tramos[0].valor, 145.14);
  assert.ok(r.traslados.some((x) => x.modalidad === "PRIVADO"));
  for (const x of r.traslados) {
    if (x.netoTotal === null) assert.equal(x.detalle?.totalAPagarAOla ?? null, null);
    else assert.ok(x.netoTotal <= (x.precioListado ?? Infinity), x.id);
  }
});

test("vuelos GOL 7 noches: 120 resultados, 24 visibles con el filtro G3", () => {
  const r = parseVuelos(fixture("vuelos-bue-rio-7n-gol.html.gz"));
  assert.equal(r.vuelos.length, 120);
  const visibles = r.vuelos.filter((v) => v.visible);
  assert.equal(visibles.length, 24);
  assert.ok(visibles.every((v) => v.aerolinea === "G3"));
});

test("vuelos GOL: neto, pasajeros y familias del primer vuelo visible (LIGHT 794)", () => {
  const v = parseVuelos(fixture("vuelos-bue-rio-7n-gol.html.gz")).vuelos.find((x) => x.visible)!;
  assert.equal(v.indice, 6);
  assert.equal(v.moneda, "USD");
  assert.equal(v.pasajeros, 2);
  assert.equal(v.netoTotal, 793.8);
  assert.equal(v.netoPorPersona, 396.9);
  assert.equal(v.desglose?.totalTarifa, 580);
  assert.equal(v.desglose?.totalImpuestos, 213.8);
  assert.deepEqual(v.familias.map((f) => f.nombre), ["BASIC", "LIGHT", "CLASSIC"]);
  assert.equal(v.familiaSeleccionada, 1);
  assert.equal(v.familias[1].seleccionada, true);
  assert.equal(v.requiereServiciosTerrestres, true);
  assert.equal(v.vencimientoEmision, "08 Dic 2026, 12:42 hs.");
});

test("vuelos: el equipaje viene marcado en cada familia tarifaria", () => {
  const v = parseVuelos(fixture("vuelos-bue-rio-7n-gol.html.gz")).vuelos.find((x) => x.visible)!;
  const [basic, light, classic] = v.familias;
  assert.deepEqual(basic.equipaje, { mochila: true, carryOn: false, valija: false });
  assert.deepEqual(light.equipaje, { mochila: true, carryOn: true, valija: false });
  assert.deepEqual(classic.equipaje, { mochila: true, carryOn: true, valija: true });
  assert.ok(basic.conCostoAdicional.includes("Equipaje de mano (carry on)"));
  assert.ok(basic.noPermite.includes("Equipaje para despachar"));
  assert.equal(basic.netoTotal, 776.8);
  assert.equal(basic.desglose?.totalTarifa, 564);
  assert.equal(classic.seleccionAsientos, true);
  // el equipaje de cada tramo coincide con el de la familia seleccionada
  assert.deepEqual(v.ida.equipaje, light.equipaje);
  assert.equal(v.ida.familia, "LIGHT");
});

test("vuelos: tramos, escalas y segmentos con fechas completas", () => {
  const v = parseVuelos(fixture("vuelos-bue-rio-7n-gol.html.gz")).vuelos.find((x) => x.visible)!;
  assert.equal(v.ida.fecha, "2027-03-08");
  assert.equal(v.ida.salida.aeropuerto, "AEP");
  assert.equal(v.ida.llegada.aeropuerto, "GIG");
  assert.equal(v.ida.escalas, 0);
  assert.equal(v.ida.llegada.fecha, "2027-03-09"); // vuelo nocturno: llega al día siguiente
  assert.equal(v.ida.segmentos[0].vuelo, "7229");
  assert.equal(v.ida.segmentos[0].operadoPor, "GOL");
  assert.equal(v.vuelta?.fecha, "2027-03-15");
  assert.equal(v.vuelta?.salida.aeropuerto, "GIG");
  assert.equal(v.vuelta?.llegada.aeropuerto, "AEP");
  const conEscalas = parseVuelos(fixture("vuelos-bue-rio-7n-gol.html.gz")).vuelos.find((x) => x.ida.escalas === 2)!;
  assert.equal(conEscalas.ida.segmentos.length, 3);
  assert.equal(conEscalas.ida.aeropuertosEscala.length, 2);
  assert.ok((conEscalas.ida.esperaMin ?? 0) > 0);
});

test("vuelos: todos los resultados traen neto, tramos y al menos una familia", () => {
  for (const f of ["vuelos-bue-rio-7n-gol", "vuelos-bue-rio-8n-jetsmart-basic", "vuelos-bue-rio-8n-jetsmart-light"]) {
    const r = parseVuelos(fixture(`${f}.html.gz`));
    assert.ok(r.vuelos.length >= 20, f);
    for (const v of r.vuelos) {
      assert.ok(v.netoTotal && v.netoTotal > 0, `${f} #${v.indice}`);
      assert.ok(v.vuelta, `${f} #${v.indice} sin vuelta`);
      assert.ok(v.familias.length >= 1);
      assert.ok(v.pasajeros === 2, `${f} #${v.indice} pax=${v.pasajeros}`);
      assert.ok(v.ida.segmentos.length === v.ida.escalas + 1, `${f} #${v.indice} segmentos`);
      assert.ok(v.ida.salida.hora && v.ida.llegada.hora);
      assert.ok(v.ida.llegada.fecha && v.ida.llegada.fecha >= v.ida.salida.fecha!);
    }
  }
});

test("vuelos JetSMART 8 noches: BASIC 777 sin carry on, LIGHT 927 con carry on", () => {
  const basic = parseVuelos(fixture("vuelos-bue-rio-8n-jetsmart-basic.html.gz")).vuelos.filter((v) => v.aerolinea === "WJ");
  const light = parseVuelos(fixture("vuelos-bue-rio-8n-jetsmart-light.html.gz")).vuelos.filter((v) => v.aerolinea === "WJ");
  const b = basic.find((v) => v.netoTotal === 777)!;
  assert.ok(b);
  assert.equal(b.familias[b.familiaSeleccionada].equipaje.carryOn, false);
  const l = light.find((v) => v.familias.some((f) => f.nombre === "LIGHT" && Math.round(f.netoTotal) === 927));
  assert.ok(l);
  const fam = l.familias.find((f) => f.nombre === "LIGHT")!;
  assert.equal(fam.equipaje.carryOn, true);
});

test("errores claros: página de login = sesión vencida, HTML ajeno = estructura", () => {
  const login = fixture("login-formulario.html");
  for (const parser of [parseVuelos, parseHoteles, parseTraslados, parseTarifasHotel]) {
    assert.throws(() => parser(login), (e: unknown) => e instanceof ParseError && e.causa === "sesion-vencida");
  }
  // sin resultados y sin ser el login: lista vacía, no error
  assert.deepEqual(parseVuelos("<html><body></body></html>").vuelos, []);
  assert.throws(() => parseTarifasHotel('{"status":"ERROR"}'), ParseError);
  assert.throws(() => parseAutocompletado('{"status":"ERROR"}'), ParseError);
});

test("errores claros: si cambia el HTML de un resultado, dice qué campo falta", () => {
  const roto = '<div class="vuelo" data-price="100"><div class="tramos"></div></div>';
  assert.throws(() => parseVuelos(roto), /vuelos\] falta "tramo de ida" en el resultado #0/);
});

test("urls: reproducen los deep-links de la sesión grabada", () => {
  assert.equal(
    urlVuelos({ origen: 281, destino: 2695, ida: "2027-03-08", vuelta: "2027-03-16", pasajeros: { adultos: 2 }, aerolinea: "WJ", escalas: 1 }),
    "/buscar/aereos?des=281.2695&dte=2027-03-08.2027-03-16&pax=2.0.0&usd=1&sup=WJ&seg=1",
  );
  assert.equal(
    urlVuelos({ origen: 281, destino: 2695, ida: "2027-03-08", vuelta: "2027-03-15", pasajeros: { adultos: 2, menores: 1 } }),
    "/buscar/aereos?des=281.2695&dte=2027-03-08.2027-03-15&pax=2.1.0&usd=1",
  );
  assert.equal(
    urlHoteles({ destino: 2695, entrada: "2027-03-08", salida: "2027-03-15", pasajeros: 2 }),
    "/buscar/hoteles?des=2695&dte=2027-03-08.2027-03-15&pax=2",
  );
  assert.equal(
    urlTarifasHotel({ destino: 2695, entrada: "2027-03-08", salida: "2027-03-15", pasajeros: 2, hotelId: "12176" }),
    "/buscar/tarifasHoteles?des=2695&dte=2027-03-08.2027-03-15&pax=2&code=12176",
  );
  assert.equal(urlTraslados({ destino: "RIO", fecha: "2027-03-08", adultos: 2 }), "/buscar/traslados?des=RIO&dte=2027-03-08&pax=2.0");
  assert.throws(() => urlVuelos({ origen: 1, destino: 2, ida: "08/03/2027", vuelta: "2027-03-16", pasajeros: { adultos: 2 } }));
  assert.throws(() => urlHoteles({ destino: 1, entrada: "2027-03-08", salida: "2027-03-09", pasajeros: 0 }));
});
