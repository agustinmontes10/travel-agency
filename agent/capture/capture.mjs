// Graba automáticamente una sesión manual en OLA para luego automatizarla.
// Uso: doble clic en "Grabar sesion OLA.cmd" (o: node capture.mjs [url-inicial])
// No requiere tocar nada: guarda pantallas, clics, campos y respuestas de red mientras
// la persona navega. Termina solo al cerrar Chrome.
//
// ATENCIÓN: la carpeta de salida puede contener cookies y credenciales. Nunca va a git.

import { chromium } from 'playwright';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const selftest = process.argv.includes('--selftest');
const startUrl = process.argv.slice(2).find((a) => !a.startsWith('--'));

const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
const out = path.join(import.meta.dirname, 'sesiones', selftest ? `selftest-${stamp}` : stamp);
const shotsDir = path.join(out, 'pantallas');
fs.mkdirSync(shotsDir, { recursive: true });

const timeline = fs.createWriteStream(path.join(out, 'timeline.log'), { flags: 'a' });
const net = fs.createWriteStream(path.join(out, 'red.jsonl'), { flags: 'a' });
const log = (msg) => timeline.write(`${new Date().toLocaleTimeString('es-AR')}  ${msg}\n`);

const browser = await chromium.launch({
  channel: 'chrome',
  headless: selftest,
  args: ['--start-maximized'],
});
const context = await browser.newContext({ viewport: null });

// ---------- Capturas automáticas (HTML + screenshot), con debounce y sin duplicados ----------
const pageIds = new Map();
const timers = new Map();
const lastHash = new Map();
let shotN = 0;

// Debounce con espera máxima: aunque sigan llegando eventos, se captura a lo sumo 6s después del primero.
const pendingSince = new Map();
function scheduleCapture(page, reason, delay = 1500) {
  const now = Date.now();
  if (!pendingSince.has(page)) pendingSince.set(page, now);
  const wait = Math.max(0, Math.min(delay, pendingSince.get(page) + 6000 - now));
  clearTimeout(timers.get(page));
  timers.set(page, setTimeout(() => {
    pendingSince.delete(page);
    capture(page, reason);
  }, wait));
}

async function capture(page, reason) {
  if (page.isClosed()) return;
  const id = pageIds.get(page);
  try {
    const html = await page.content();
    const hash = crypto.createHash('sha1').update(html).digest('hex');
    if (lastHash.get(page) === hash) return;
    lastHash.set(page, hash);
    const n = String(++shotN).padStart(4, '0');
    const base = path.join(shotsDir, `${n}-p${id}`);
    fs.writeFileSync(`${base}.html`, html);
    await page.screenshot({ path: `${base}.png`, timeout: 10_000 });
    log(`📸 ${n} [p${id}] (${reason}) ${page.url()}`);
  } catch {}
}

// ---------- Registro de clics, campos y Enter dentro de la página ----------
await context.exposeBinding('__olaRec', ({ page }, ev) => {
  const id = pageIds.get(page) ?? '?';
  log(`[p${id}] ${ev.type}: ${ev.desc}`);
  scheduleCapture(page, ev.type);
});

await context.addInitScript(() => {
  const describe = (el) => {
    if (!el || !el.tagName) return '?';
    const parts = [el.tagName.toLowerCase()];
    if (el.id) parts.push(`#${el.id}`);
    for (const attr of ['name', 'aria-label', 'placeholder', 'title']) {
      const v = el.getAttribute(attr);
      if (v) parts.push(`[${attr}=${v}]`);
    }
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 3).join('.') : '';
    if (cls) parts.push(`.${cls}`);
    if (el.type !== 'password') {
      const txt = (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80);
      if (txt) parts.push(`"${txt}"`);
    }
    return parts.join(' ');
  };
  const send = (type, desc) => {
    try { window.__olaRec({ type, desc }); } catch {}
  };
  const clickable = 'a,button,input,select,label,summary,[role=button],[role=tab],[role=option],[onclick]';
  document.addEventListener('click', (e) => {
    const el = (e.target.closest && e.target.closest(clickable)) || e.target;
    send('click', describe(el));
  }, true);
  document.addEventListener('change', (e) => {
    const el = e.target;
    let value;
    // Enmascarar también si "mostrar contraseña" cambió el type a text, y los códigos 2FA.
    const ident = `${el.name || ''} ${el.id || ''} ${el.placeholder || ''} ${el.autocomplete || ''}`;
    if (el.type === 'password' || /pass|contrase|clave|pwd|2fa|otp|token|one-time/i.test(ident)) value = '***';
    else if (el.tagName === 'SELECT') value = el.options[el.selectedIndex]?.text;
    else if (el.type === 'checkbox' || el.type === 'radio') value = el.checked;
    else value = el.value;
    send('campo', `${describe(el)} = ${JSON.stringify(value)}`);
  }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') send('enter', describe(e.target));
  }, true);
});

// ---------- Pestañas y navegación ----------
context.on('page', (page) => {
  const id = pageIds.size + 1;
  pageIds.set(page, id);
  log(`[p${id}] pestaña abierta`);
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) {
      log(`[p${id}] → ${frame.url()}`);
      scheduleCapture(page, 'navegación', 2000);
    }
  });
  page.on('load', () => scheduleCapture(page, 'carga', 1000));
  page.on('close', () => {
    log(`[p${id}] pestaña cerrada`);
    clearTimeout(timers.get(page));
    if (context.pages().length === 0) browser.close().catch(() => {});
  });
});

// ---------- Red: llamadas XHR/fetch con su respuesta, y documentos ----------
const maskSecrets = (s) =>
  s?.replace(/("?(?:pass(?:word)?|clave|contrase(?:n|ñ)a|pwd|token)"?\s*[:=]\s*"?)[^&",}\s]*/gi, '$1***');

context.on('response', async (res) => {
  const req = res.request();
  const type = req.resourceType();
  if (!['xhr', 'fetch', 'document'].includes(type)) return;
  // Resultados que llegan por XHR después de la carga (ej. "Ver más tarifas"): capturar cuando se asienten.
  if (type !== 'document') {
    try {
      const page = req.frame().page();
      const sameSite = new URL(res.url()).host === new URL(page.url()).host;
      if (pageIds.has(page) && sameSite) scheduleCapture(page, 'datos', 3000);
    } catch {}
  }
  const entry = {
    t: new Date().toISOString(),
    type,
    method: req.method(),
    url: res.url(),
    status: res.status(),
    contentType: res.headers()['content-type'] ?? '',
    postData: maskSecrets(req.postData()?.slice(0, 20_000)),
  };
  if (type !== 'document') {
    try {
      const body = await res.text();
      entry.body = body.length > 2_000_000 ? `${body.slice(0, 2_000_000)}…[truncado]` : body;
    } catch {}
  }
  net.write(`${JSON.stringify(entry)}\n`);
});

// ---------- Fin ----------
let finished = false;
function finish() {
  if (finished) return;
  finished = true;
  log('fin de la sesión');
  timeline.end();
  net.end(() => process.exit(0));
}
browser.on('disconnected', finish);
process.on('SIGINT', () => browser.close().catch(finish));

log(`sesión iniciada → ${out}`);
const firstPage = await context.newPage();

if (selftest) {
  await context.route('http://selftest.local/**', (route) => {
    const url = route.request().url();
    if (url.endsWith('/api')) return route.fulfill({ json: { precio: 123, password: 'x' } });
    return route.fulfill({
      contentType: 'text/html',
      body: `<form><input name="destino"><input type="password" name="clave">
        <button type="button" id="buscar" onclick="fetch('/api',{method:'POST',body:'clave=secreta&destino=RIO'}).then(r=>r.json()).then(j=>document.body.insertAdjacentHTML('beforeend','<p>'+j.precio+'</p>'))">Buscar</button></form>`,
    });
  });
  await firstPage.goto('http://selftest.local/');
  await firstPage.fill('[name=destino]', 'Rio');
  await firstPage.locator('[name=destino]').dispatchEvent('change');
  await firstPage.fill('[name=clave]', 'secreta');
  await firstPage.locator('[name=clave]').dispatchEvent('change');
  await firstPage.click('#buscar');
  await firstPage.waitForTimeout(4500);
  await firstPage.close();
} else if (startUrl) {
  await firstPage.goto(startUrl).catch(() => {});
}
