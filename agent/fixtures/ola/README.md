# Fixtures de OLA Mayorista

HTML y JSON reales de OLA, capturados con Iara el **2026-12-06** (sesión `agent/capture/sesiones/2026-12-06-15-37-56`, local y gitignoreada). Sirven para desarrollar y testear los parsers sin entrar a OLA.

- Los precios son de esa fecha: sirven para tests, no como tarifas vigentes.
- Están **sanitizados**: sin scripts (IDs de sesión/websocket), sin el formulario del usuario logueado, emails reemplazados por `agente@example.com`. Revisar igual antes de agregar fixtures nuevos.
- Los `.gz` son HTML comprimidos (los originales pesan 6–25 MB). En tests: `zlib.gunzipSync(fs.readFileSync(path)).toString('utf8')`. Para mirarlos: `zcat archivo.html.gz | less`.

Qué es cada archivo: ver `desc` en [`manifest.json`](./manifest.json).

## Regenerar o agregar fixtures

Desde `agent/`:

```bash
node capture/extraer-fixtures.mjs capture/sesiones/<sesion> fixtures/ola/manifest.json fixtures/ola --redact "NOMBRE APELLIDO,usuario"
```

`--redact` recibe los textos personales a borrar (nombre del usuario de OLA, etc.). No los escribas en el código ni en el manifest.

## Dónde está cada dato (resumen; detalle en `agent/ESTADO.md` §2.3)

| Dato | Fixture | Dónde |
|---|---|---|
| Neto hotel | `hoteles-rio.html.gz`, `hotel-tarifas-augustos-12176.html` | `.detalle-tarifa table.tarifa-tabla-izq` → fila "TOTAL A PAGAR A OLA" (no usar `.precio-actual`, que es VENTA AGENCIA) |
| Régimen / habitación | idem | `li.rp` / `li.th` |
| Coordenadas y categoría de hoteles | `hoteles-rio.html.gz` | `textarea[name=map_locations]` (JSON) |
| Neto traslado | `traslados-rio.html` | misma tabla "TOTAL A PAGAR A OLA" |
| Neto aéreo | `vuelos-*.html.gz` | "Detalle de tarifa" → "Neto Total a pagar", desglose por tipo de pax |
| Equipaje por familia tarifaria | `vuelos-*.html.gz` | atributos `data-moc`, `data-con`, `data-chk`, … en `.bf-upsell-block` |
| Códigos de destino | `autocompletado-*.json` | `groups[].Items[].Code` (traslados: `items[].Code`) |
| Selectores de login / 2FA | `login-*.html` | `input[name="login:user"]`, `input[name="login:pass"]`, `input[name="login:2fa[]"]` ×6 |
