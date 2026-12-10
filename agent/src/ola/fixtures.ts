import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../fixtures/ola");

/** Lee un fixture de agent/fixtures/ola (descomprime los .gz). Solo para tests. */
export function fixture(nombre: string): string {
  const buf = fs.readFileSync(path.join(DIR, nombre));
  return (nombre.endsWith(".gz") ? zlib.gunzipSync(buf) : buf).toString("utf8");
}
