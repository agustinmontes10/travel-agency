// Extrae fixtures sanitizados de una sesión capturada, para desarrollar y testear parsers sin OLA.
//
// Uso:
//   node extraer-fixtures.mjs <carpeta-sesion> <manifest.json> <carpeta-salida> [--redact "texto1,texto2"]
//
// manifest.json: lista de entradas
//   { "to": "hoteles.html",  "from": "pantallas/0043-p1.html", "desc": "..." }
//   { "to": "tarifas.html",  "fromXhr": { "url": "tarifasHoteles", "minBody": 100000 }, "desc": "..." }
//   { "to": "ac.json",       "fromXhr": { "url": "/buscar/aereos$", "post": "q=BUE" }, "desc": "..." }
// "url" es una regex sobre la URL; "post" busca en el postData decodificado. Se toma la primera coincidencia.
// Si "to" termina en .gz, se guarda comprimido.
//
// Sanitización: quita scripts (IDs de sesión/websocket), estilos, svg, iframes, comentarios, el formulario
// de usuario logueado (nombre + email), emails sueltos y los textos pasados en --redact (no los hardcodees acá).

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const args = process.argv.slice(2);
const redactIdx = args.indexOf('--redact');
const redactTerms = redactIdx >= 0 ? args.splice(redactIdx, 2)[1].split(',').map((s) => s.trim()).filter(Boolean) : [];
const [sessionDir, manifestPath, outDir] = args;
if (!sessionDir || !manifestPath || !outDir) {
  console.error('Uso: node extraer-fixtures.mjs <carpeta-sesion> <manifest.json> <carpeta-salida> [--redact "a,b"]');
  process.exit(1);
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function sanitizeText(text) {
  // El lookbehind fuerza a empezar al inicio de cada "palabra": sin él, los atributos URL-encoded
  // gigantes de OLA hacen que la regex sea cuadrática.
  let out = text.replace(/(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,255}\.[A-Za-z]{2,}/g, 'agente@example.com');
  for (const term of redactTerms) {
    // Tolera saltos de línea / <br> entre palabras (ej. "NOMBRE<br>APELLIDO").
    const flexible = term.split(/\s+/).map(escapeRe).join('(?:\\s|<br\\s*/?>)+');
    out = out.replace(new RegExp(flexible, 'gi'), '[REDACTADO]');
  }
  return out;
}

function sanitizeHtml(html) {
  const out = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, '')
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, '')
    .replace(/<link\b[^>]*>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    // Formulario flotante del usuario logueado: nombre, iniciales y email.
    .replace(/<form class="app-form-login"[\s\S]*?<\/form>/gi, '<form class="app-form-login"><!-- usuario removido --></form>');
  return sanitizeText(out);
}

const decodePost = (s) => {
  try { return decodeURIComponent((s ?? '').replace(/\+/g, ' ')); } catch { return s ?? ''; }
};

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
let netEntries;
const loadNet = () =>
  (netEntries ??= fs.readFileSync(path.join(sessionDir, 'red.jsonl'), 'utf8').split('\n').filter(Boolean).map(JSON.parse));

fs.mkdirSync(outDir, { recursive: true });
let failed = false;

for (const entry of manifest) {
  let raw;
  if (entry.from) {
    raw = fs.readFileSync(path.join(sessionDir, entry.from), 'utf8');
  } else if (entry.fromXhr) {
    const { url, post, minBody = 0 } = entry.fromXhr;
    const re = new RegExp(url);
    const hit = loadNet().find(
      (e) => re.test(e.url) && (!post || decodePost(e.postData).includes(post)) && (e.body?.length ?? 0) >= minBody,
    );
    if (!hit) {
      console.error(`✗ ${entry.to}: no se encontró la respuesta de red`);
      failed = true;
      continue;
    }
    if (hit.body.endsWith('…[truncado]')) console.warn(`⚠ ${entry.to}: el body estaba truncado en la captura`);
    raw = hit.body;
  }

  const isJson = entry.to.replace(/\.gz$/, '').endsWith('.json');
  let clean;
  if (isJson) {
    clean = sanitizeText(JSON.stringify(JSON.parse(raw), null, 2));
  } else {
    clean = sanitizeHtml(raw);
  }

  const dest = path.join(outDir, entry.to);
  const data = entry.to.endsWith('.gz') ? zlib.gzipSync(clean, { level: 9 }) : clean;
  fs.writeFileSync(dest, data);
  const kb = (n) => `${Math.round(n / 1024)} KB`;
  console.log(`✓ ${entry.to.padEnd(40)} ${kb(raw.length).padStart(9)} → ${kb(data.length).padStart(8)}`);
}

process.exit(failed ? 1 : 0);
