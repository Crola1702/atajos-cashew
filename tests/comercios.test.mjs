import { test } from "node:test";
import assert from "node:assert/strict";
import { leerCompras, anotarCompra, resumirComercios, exportarReglas } from "../comercios.js";
import { parseSMS } from "../parser.js";

const c = (comercio, fecha, monto, extra) => ({ comercio, fecha, monto, ...extra });

test("parseSMS distingue comercios con y sin regla", () => {
  const sms = (x) => `DAVIbank: Realizaste transaccion en ${x} por 1,000 con tu tarjeta Visa Oro 2026/12/01 7:05:00`;
  assert.equal(parseSMS(sms("RAPPI")).conRegla, true);
  assert.equal(parseSMS(sms("LA LORA")).conRegla, false);
});

test("el mismo SMS dos veces no se duplica ni borra el tipo elegido", () => {
  let l = anotarCompra([], c("LA LORA", "2026-09-25T12:00", 100));
  l = anotarCompra(l, c("LA LORA", "2026-09-25T12:00", 100, { tipo: "Cena" }));
  l = anotarCompra(l, c("LA LORA", "2026-09-25T12:00", 100));
  assert.equal(l.length, 1);
  assert.equal(l[0].tipo, "Cena");
  assert.equal(anotarCompra(l, c("LA LORA", "2026-09-26T12:00", 100)).length, 2);
});

test("leer: tolera datos dañados y quita lo que ya tiene regla", () => {
  assert.deepEqual(leerCompras(null), []);
  assert.deepEqual(leerCompras("{roto"), []);
  assert.deepEqual(leerCompras("{}"), []);
  const l = [null, {}, c("RAPPI", "2026-09-25T12:00", 1), c("LA LORA", "2026-09-25T12:00", 1)];
  assert.deepEqual(leerCompras(JSON.stringify(l)).map((x) => x.comercio), ["LA LORA"]);
});

test("resumen: frecuencia, última fecha, y las comidas se agrupan", () => {
  const [a, b] = resumirComercios([
    c("ZETA", "2026-09-01T12:00", 1, { tipo: "Otro", titulo: "Regalo" }),
    c("LA LORA", "2026-09-25T12:00", 1, { tipo: "Almuerzo", titulo: "Almuerzo" }),
    c("LA LORA", "2026-09-20T20:00", 1, { tipo: "Cena" }),
    c("LA LORA", "2026-09-21T20:00", 1, { tipo: "Polas" }),
  ]);
  assert.deepEqual([a.comercio, a.veces, a.ultima, a.tipo, a.titulos], ["LA LORA", 3, "2026-09-25", "comida", []]);
  assert.deepEqual([b.comercio, b.tipo, b.titulos], ["ZETA", "", ["Regalo"]]);
});

test("exportación: se puede pegar en REGLAS y reconoce solo ese comercio", () => {
  const raro = "A/B*C (SEDE 1.0) [X]";
  const txt = exportarReglas([
    c(raro, "2026-09-25T12:00", 98765, { tipo: "Polas" }),
    c("X", "2026-09-25T12:00", 98765, { tipo: "Ropa" }),
    c("SIN TIPO", "2026-09-25T12:00", 98765),
  ]);
  const reglas = new Function(`return [\n${txt}];`)();
  assert.equal(reglas.length, 2);
  const tipo = (x) => (reglas.find(([rx]) => rx.test(x)) || [])[1];
  assert.equal(tipo(raro), "Polas");
  assert.equal(tipo("X"), "Ropa");
  assert.equal(tipo("EXTRA"), undefined);
  assert.match(txt, /\/\/ \[\/\^SIN TIPO\$\/i, "\?"\]/);
  assert.doesNotMatch(txt, /98765/);
});
