# Bot de cotizaciones MT Turismo — Estado del proyecto

_Última actualización: 2026-12-09 (fixtures extraídos)_

Asistente interno que navega **OLA Mayorista** (ola.com.ar) con la cuenta de MT Turismo, busca vuelos, hoteles y traslados según pedidos en lenguaje natural de la agente, y arma cotizaciones con precios **netos**. Solo busca y cotiza: no reserva, no paga, no emite.

- Requerimientos funcionales: [`Requerimientos_bot_cotizaciones_MT_Turismo_actualizado.md`](./Requerimientos_bot_cotizaciones_MT_Turismo_actualizado.md)
- Acceso a OLA: solo lo tiene **Iara** (dueña de MT Turismo). Todo lo que requiera entrar a OLA real se hace con ella presente (login con 2FA).

---

## 1. Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Interfaz | Vista de chat en el **panel admin** de la web (`/admin/cotizador`), no WhatsApp (por ahora) | Resultados tabulares, botones de aprobación, historial; auth ya existe |
| Dónde corre | **UI en la web (Vercel)** + **worker aparte** (Railway/Fly/VPS) | Búsquedas de minutos, Chromium, sesión persistente: no entran en serverless |
| Repo | **Mismo repo**: worker en `agent/`, UI en `src/features/cotizador/` | Comparten el esquema Prisma; una sola fuente de migraciones |
| Comunicación web ↔ worker | Tablas en Supabase Postgres (`Quote`, `QuoteMessage`, `QuoteItem`, `Job`) + Supabase Realtime o polling | Sin API extra; la web solo encola, el worker ejecuta |
| RPA vs IA | **Híbrido**: LLM interpreta, pregunta y orquesta; herramientas RPA **deterministas** extraen datos | Los precios los extrae código, nunca el modelo (req. 5.4 y 13) |
| Credenciales OLA | Solo en el worker. Nunca en la web ni en logs | Req. 2 |
| CAPTCHA / 2FA | El worker pausa el job (`requiere_intervencion`) y la UI le pide el código a la agente | Req. 15: no eludir controles |

Arquitectura:

```
Web (Vercel) /admin/cotizador ──escribe──▶ Supabase (Quote, QuoteMessage, QuoteItem, Job) ◀──lee/escribe── Worker (agent/)
     ▲                                              │                                                    LLM + Playwright
     └──────────── Realtime / polling ──────────────┘                                                    sesión OLA persistida
```

Herramientas que el LLM podrá llamar (todas devuelven datos estructurados): `buscarVuelos`, `buscarHoteles`, `obtenerTarifasHotel`, `buscarTraslados`, `reverificar`.

---

## 2. Hecho

### 2.1 Herramienta de captura de sesiones — `agent/capture/`

Graba automáticamente una sesión manual en OLA: capturas + HTML de cada pantalla, log de clics/campos, y respuestas de red (XHR/fetch con body).

- Uso: doble clic en `agent/capture/Grabar sesion OLA.cmd` → se abre Chrome → navegar → cerrar Chrome.
- Salida: `agent/capture/sesiones/<timestamp>/` (`timeline.log`, `red.jsonl`, `pantallas/NNNN-pX.{html,png}`). **Gitignoreada: contiene cookies de OLA.**
- Enmascara contraseñas y códigos 2FA (incluso si se usa "mostrar contraseña").
- Prueba automática: `node capture.mjs --selftest`.
- Usa el Chrome instalado (`channel: 'chrome'`), no descarga navegadores.

### 2.2 Sesión capturada con Iara — 2026-12-06

Carpeta: `agent/capture/sesiones/2026-12-06-15-37-56/` (147 MB, local, gitignoreada). Lo necesario ya está extraído y sanitizado en `agent/fixtures/ola/` — **usar los fixtures, no esta carpeta**.

Recorrido: login (+2FA) → vuelos BUE→RIO 2 adultos, comparó 8–16/03/2027 (8 noches) vs 8–15/03/2027 (7 noches) → hoteles Río 8–15/03 → "Ver más tarifas" de Augusto's Copacabana → traslados Río 08/03.

Archivos clave:
| Qué | Dónde |
|---|---|
| Resultados vuelos (con familias tarifarias y detalle) | `pantallas/0037-p1.html` (26 MB) |
| Resultados hoteles (50 hoteles, con detalle neto embebido) | `pantallas/0043-p1.html` |
| "Ver más tarifas" de un hotel (99 tarifas) | body del XHR `tarifasHoteles` en `red.jsonl` (la pantalla 0044 quedó cargando) |
| Resultados traslados (65) | `pantallas/0048-p1.html` |
| Autocompletado de destinos (JSON) | `red.jsonl`, POST a `/buscar/{aereos,hoteles,traslados}` con `q=` |

### 2.3 Hallazgos técnicos sobre OLA

- **Login**: "INGRESO AGENCIAS" → usuario + contraseña + **2FA de 6 dígitos**. POST XHR a `/` (framework propio con `ws:id` / `xhr:id`). Hay que persistir sesión (storageState) y averiguar cuánto dura.
- **Búsquedas por URL (deep-link)** — no hace falta llenar formularios:
  - Vuelos: `/buscar/aereos?des=<origen>.<destino>&dte=<ida>.<vuelta>&pax=<adl>.<chd>.<inf>&usd=1` — filtros: `&sup=<aerolínea>&seg=<escalas>`
  - Hoteles: `/buscar/hoteles?des=<ciudad>&dte=<in>.<out>&pax=2`
  - Tarifas de un hotel: `/buscar/tarifasHoteles?des=..&dte=..&pax=..&code=<hotelId>`
  - Traslados: `/buscar/traslados?des=<IATA>&dte=<fecha>&pax=2.0`
  - Sirven también como "enlace directo a OLA" (req. 4.4 / 5.3).
- **Códigos de destino**: autocompletado devuelve JSON con `Code` (Buenos Aires = 281, Río = 2695; traslados usan `RIO`).
- **No hay API JSON de resultados**: llegan como fragmentos HTML por XHR, en chunks (`token`, `chunk`). Hay que parsear HTML (está bien estructurado, con clases semánticas).
- **Hoteles y traslados — neto**: cada tarifa trae embebida (oculta) la tabla de "Detalle de la tarifa": `NETO AGENCIA | IVA A PAGAR | GASTO DE GESTIÓN | TOTAL A PAGAR A OLA` (+ tabla de VENTA AGENCIA). **No hace falta abrir popups.** El precio del listado es VENTA AGENCIA, no el neto (ej.: listado USD 712,55 vs total a pagar a OLA USD 628,06). Régimen y habitación: `<li class="rp">Desayuno</li><li class="th">Double luxury</li>`.
- **Hoteles — mapa**: la página trae un JSON por hotel con `lat`, `lon`, `category`, `name`, `address`, `fare` → permite calcular distancia real a playa/centro.
- **Vuelos — equipaje**: cada familia tarifaria (BASIC, LIGHT, …) trae flags en atributos (`data-moc`, `data-con`, `data-chk`, `data-sea`, `data-pri`, `data-mel`) y "Esto incluye: …". La más barata suele no incluir carry on (ej.: BASIC 777 → LIGHT 927 / 794).
- **Vuelos — neto**: "Detalle de tarifa" con desglose por tipo de pax (tarifa, comisión, impuestos) y "Neto Total a pagar". Precio "Tarifa neta" incluye impuestos, no gastos de gestión.
- **Condiciones a mostrar**: algunas tarifas dicen "TARIFA NETA DE OPERADOR, REQUIERE SERVICIOS TERRESTRES" (solo válidas con hotel). También "Vencimiento de emisión".

---

## 3. Pendiente

### Próximos pasos (en orden sugerido; B, C y D pueden ir en paralelo)

**A. Fixtures** — ✅ hecho (2026-12-09)
- 12 fixtures sanitizados en [`agent/fixtures/ola/`](./fixtures/ola/README.md) (login, 2FA, vuelos ×3, hoteles, tarifas de hotel, traslados, autocompletados ×4), generados con `agent/capture/extraer-fixtures.mjs` desde `manifest.json`. Verificado: sin nombre/email del usuario, sin scripts ni ID de sesión.
- La sesión original sigue en `agent/capture/sesiones/2026-12-06-15-37-56/` (local, gitignoreada). Se puede borrar cuando ya no haga falta volver a extraer nada.

**B. Base de datos + UI** (independiente de OLA)
- Esquema Prisma: `Quote`, `QuoteMessage`, `QuoteItem` (tipo vuelo/hotel/traslado, estado `opcion|aprobado|descartado`, neto, moneda, `consultadoEn`, referencia/URL de OLA), `Job` (estado, progreso, `requiere_intervencion`).
- Feature `src/features/cotizador/` siguiendo el patrón del repo (schemas / repository / service / actions / components).
- Vista `/admin/cotizador`: listado de cotizaciones, chat, tarjetas de opciones con botón "Aprobar", pedido de código 2FA.

**C. Parsers** — ✅ hecho (2026-12-10), en [`agent/src/ola/`](./src/ola/)
- `parseVuelos`, `parseHoteles`, `parseTarifasHotel`, `parseTraslados`, `parseAutocompletado` → objetos validados con Zod (`schemas.ts`). Reciben el HTML/JSON crudo y no tocan la red.
- `urls.ts` arma los deep-links de búsqueda (`urlVuelos`, `urlHoteles`, `urlTarifasHotel`, `urlTraslados`); `errores.ts` define `ParseError` (`causa`: `estructura` si OLA cambió el HTML y dice qué campo falta, `sesion-vencida` si la página devuelta es el login).
- Tests contra los 12 fixtures: `cd agent && npm install && npm test` (`npm run typecheck` para tipos).
- Reglas que respetan los parsers: el precio del listado (`precioListado`) es la **venta**; el neto es `netoTotal` = "TOTAL A PAGAR A OLA" (hoteles/traslados) o "Neto Total a pagar" (vuelos). Si OLA no muestra el desglose, el neto queda en `null`, nunca se reemplaza por la venta.
- Vuelos: la página trae todos los resultados y oculta los que no pasan el filtro (`&sup=`, `&seg=`); cada vuelo trae `visible`. Cada familia tarifaria (BASIC/LIGHT/FULL…) trae su neto, equipaje (`mochila`/`carryOn`/`valija`), qué incluye, qué cuesta aparte y qué no permite. `netoPorPersona` es el promedio (neto total / pasajeros).
- Pendiente de los parsers: no hay fixtures de escalas con menores/infantes, varias habitaciones ni la vuelta con otra aerolínea; al aparecer habrá que ampliar los tests.

**D. Worker** (con herramientas mockeadas primero)
- Cola de `Job`s, loop del agente LLM con tool use, herramientas falsas con la misma forma que las reales.
- Después: cliente OLA real con Playwright (login, 2FA vía UI, sesión persistida, búsquedas por URL, espera de chunks) — **requiere sesión con Iara**.

### Preguntas abiertas
- ¿OLA ofrece API/XML para agencias? (preguntar al ejecutivo comercial)
- ¿Las condiciones de uso de OLA permiten automatización? (req. 15)
- ¿Se puede crear un usuario de OLA exclusivo para el bot?
- ¿Cada cuánto vence la sesión / se vuelve a pedir 2FA?
- ¿Hay calendario de fechas flexibles en vuelos? (no se vio; si no, el mes completo son muchas búsquedas)
- Faltó capturar: vuelos con escalas, detalle del tramo de vuelta, búsqueda con menores, varias habitaciones.
- Hosting del worker y proveedor/modelo del LLM: sin definir.
