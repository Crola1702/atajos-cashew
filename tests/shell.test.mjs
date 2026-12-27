// Revisa que todo lo que precachea el service worker exista y que el
// manifiesto cumpla lo necesario para instalar y compartir.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const root = new URL("../", import.meta.url);
const sw = readFileSync(new URL("sw.js", root), "utf8");

test("los archivos precacheados existen", () => {
  const assets = [...sw.match(/const ASSETS = \[([\s\S]*?)\];/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  for (const a of assets) {
    if (a === "./") continue;
    assert.ok(existsSync(new URL(a, root)), `falta ${a}`);
  }
});

test("el workflow puede inyectar la versión", () => {
  assert.match(sw, /const VERSION = "dev";/);
});

test("manifiesto instalable con share target", () => {
  const m = JSON.parse(readFileSync(new URL("manifest.webmanifest", root), "utf8"));
  assert.equal(m.display, "standalone");
  assert.equal(m.start_url, "./");
  assert.equal(m.scope, "./");
  assert.ok(m.icons.some((i) => i.sizes === "192x192"));
  assert.ok(m.icons.some((i) => i.sizes === "512x512" && i.purpose === "any"));
  assert.ok(m.icons.some((i) => i.purpose === "maskable"));
  assert.deepEqual(m.share_target.params, { title: "title", text: "text", url: "url" });
});

test("sin llamadas a terceros en el HTML", () => {
  const html = readFileSync(new URL("index.html", root), "utf8");
  assert.doesNotMatch(html, /googleapis|gstatic|https?:\/\/(?!cashewapp\.web\.app)/);
});

test("el workflow publica todos los módulos que precachea el service worker", () => {
  const cp = readFileSync(new URL(".github/workflows/pages.yml", root), "utf8").match(/cp -r (.+) _site\//)[1].split(" ");
  for (const [, js] of sw.matchAll(/"\.\/([\w-]+\.js)"/g)) assert.ok(cp.includes(js), `pages.yml no copia ${js}`);
});
